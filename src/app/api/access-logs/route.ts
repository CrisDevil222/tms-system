import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { canCurrentUserAccessMonitor } from "@/lib/accessMonitor";
import { isCurrentUserAdmin } from "@/lib/checkPermission";
import { getActiveBlockedIps, getRemainingBlockMinutes } from "@/lib/ipBlock";

export const dynamic = "force-dynamic";

const BOT_UA_PATTERN =
  /HeadlessChrome|vercel-screenshot|bot|crawler|spider|slurp|lighthouse|uptimerobot|pingdom|prerender|phantomjs|puppeteer|playwright/i;

function isBotUserAgent(ua?: string | null): boolean {
  return Boolean(ua && BOT_UA_PATTERN.test(ua));
}

function toVietnamDateKey(date: Date): string {
  const vn = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const y = vn.getUTCFullYear();
  const m = String(vn.getUTCMonth() + 1).padStart(2, "0");
  const d = String(vn.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export async function GET(req: Request) {
  const allowed = await canCurrentUserAccessMonitor();
  if (!allowed) {
    return NextResponse.json(
      { error: "Bạn không có quyền truy cập trang Giám sát truy cập." },
      { status: 403 }
    );
  }

  try {
    const isAdmin = await isCurrentUserAdmin();
    const { searchParams } = new URL(req.url);
    const daysParam = parseInt(searchParams.get("days") || "7", 10);
    const days = [1, 7, 30, 90].includes(daysParam) ? daysParam : 7;
    const search = (searchParams.get("search") || "").trim();
    const eventType = searchParams.get("eventType") || "all";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(10, parseInt(searchParams.get("limit") || "25", 10) || 25));

    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));

    const whereClause: any = {
      createdAt: { gte: since },
    };
    if (eventType === "login" || eventType === "login_failed" || eventType === "page_view") {
      whereClause.eventType = eventType;
    } else if (eventType === "pending_failed") {
      whereClause.eventType = "login_failed";
      whereClause.reviewStatus = null;
    } else if (eventType === "guest") {
      whereClause.OR = [{ userEmail: null }, { eventType: "login_failed" }];
    }

    if (search) {
      const searchOr = [
        { ipAddress: { contains: search, mode: "insensitive" } },
        { userEmail: { contains: search, mode: "insensitive" } },
        { userName: { contains: search, mode: "insensitive" } },
        { path: { contains: search, mode: "insensitive" } },
      ];
      if (whereClause.OR) {
        whereClause.AND = [{ OR: whereClause.OR }, { OR: searchOr }];
        delete whereClause.OR;
      } else {
        whereClause.OR = searchOr;
      }
    }

    const [totalFiltered, logs, allInRange, activeBlockRows] = await Promise.all([
      prisma.accessLog.count({ where: whereClause }),
      prisma.accessLog.findMany({
        where: whereClause,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          userEmail: true,
          userName: true,
          ipAddress: true,
          path: true,
          userAgent: true,
          eventType: true,
          reviewStatus: true,
          reviewedBy: true,
          reviewedAt: true,
          reviewNote: true,
          createdAt: true,
        },
      }),
      prisma.accessLog.findMany({
        where: { createdAt: { gte: since } },
        select: {
          ipAddress: true,
          userEmail: true,
          userName: true,
          userAgent: true,
          eventType: true,
          reviewStatus: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10000,
      }),
      getActiveBlockedIps(),
    ]);

    const now = new Date();
    const activeBlocks = activeBlockRows.map((b) => ({
      id: b.id,
      ipAddress: b.ipAddress,
      reason: b.reason,
      blockedBy: b.blockedBy,
      sourceLogId: b.sourceLogId,
      blockedUntil: b.blockedUntil.toISOString(),
      remainingMinutes: getRemainingBlockMinutes(b.blockedUntil, now),
    }));
    const activeBlockMap = new Map(activeBlocks.map((b) => [b.ipAddress, b]));

    const todayKey = toVietnamDateKey(now);
    const uniqueIpSet = new Set<string>();
    const uniqueUserSet = new Set<string>();
    let totalVisits = 0;
    let totalLogins = 0;
    let failedLogins = 0;
    let unresolvedFailedLogins = 0;
    let accidentalFailedLogins = 0;
    let illegalFailedLogins = 0;
    let guestVisits = 0;
    let todayVisits = 0;
    let todayFailedLogins = 0;
    let todayUnresolvedFailedLogins = 0;
    let todayGuestVisits = 0;

    const dailyMap = new Map<
      string,
      { visits: number; ips: Set<string>; logins: number; failed: number; guests: number }
    >();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dailyMap.set(toVietnamDateKey(d), {
        visits: 0,
        ips: new Set(),
        logins: 0,
        failed: 0,
        guests: 0,
      });
    }

    const ipMap = new Map<
      string,
      {
        count: number;
        logins: number;
        failed: number;
        unresolvedFailed: number;
        guests: number;
        lastSeen: Date;
        users: Set<string>;
      }
    >();
    const userMap = new Map<
      string,
      {
        email: string;
        name: string;
        count: number;
        logins: number;
        failed: number;
        lastIp: string;
        lastSeen: Date;
      }
    >();

    for (const row of allInRange) {
      const isFailed = row.eventType === "login_failed";
      const isUnresolvedFailed = isFailed && !row.reviewStatus;
      const isLogin = row.eventType === "login";
      const isBot = !isLogin && !isFailed && isBotUserAgent(row.userAgent);
      const isGuest = !isBot && (!row.userEmail || isFailed);
      const dayKey = toVietnamDateKey(row.createdAt);
      const isToday = dayKey === todayKey;

      if (isBot) continue;

      totalVisits += 1;
      uniqueIpSet.add(row.ipAddress);
      if (row.userEmail && !isFailed) uniqueUserSet.add(row.userEmail.toLowerCase());
      if (isLogin) totalLogins += 1;
      if (isFailed) {
        failedLogins += 1;
        if (row.reviewStatus === "accidental") {
          accidentalFailedLogins += 1;
        } else if (row.reviewStatus === "illegal") {
          illegalFailedLogins += 1;
        } else {
          unresolvedFailedLogins += 1;
        }
      }
      if (isGuest) guestVisits += 1;

      if (isToday) {
        todayVisits += 1;
        if (isFailed) todayFailedLogins += 1;
        if (isUnresolvedFailed) todayUnresolvedFailedLogins += 1;
        if (isGuest) todayGuestVisits += 1;
      }

      const bucket = dailyMap.get(dayKey);
      if (bucket) {
        bucket.visits += 1;
        bucket.ips.add(row.ipAddress);
        if (isLogin) bucket.logins += 1;
        if (isFailed) bucket.failed += 1;
        if (isGuest) bucket.guests += 1;
      }

      const ipEntry = ipMap.get(row.ipAddress) ?? {
        count: 0,
        logins: 0,
        failed: 0,
        unresolvedFailed: 0,
        guests: 0,
        lastSeen: row.createdAt,
        users: new Set<string>(),
      };
      ipEntry.count += 1;
      if (isLogin) ipEntry.logins += 1;
      if (isFailed) ipEntry.failed += 1;
      if (isUnresolvedFailed) ipEntry.unresolvedFailed += 1;
      if (isGuest) ipEntry.guests += 1;
      if (row.createdAt > ipEntry.lastSeen) ipEntry.lastSeen = row.createdAt;
      if (row.userEmail && !isFailed) ipEntry.users.add(row.userEmail);
      ipMap.set(row.ipAddress, ipEntry);

      if (row.userEmail && !isFailed) {
        const key = row.userEmail.toLowerCase();
        const uEntry = userMap.get(key) ?? {
          email: row.userEmail,
          name: row.userName || row.userEmail,
          count: 0,
          logins: 0,
          failed: 0,
          lastIp: row.ipAddress,
          lastSeen: row.createdAt,
        };
        uEntry.count += 1;
        if (isLogin) uEntry.logins += 1;
        if (row.createdAt >= uEntry.lastSeen) {
          uEntry.lastSeen = row.createdAt;
          uEntry.lastIp = row.ipAddress;
        }
        userMap.set(key, uEntry);
      }
    }

    const dailySeries = Array.from(dailyMap.entries()).map(([dateKey, v]) => {
      const [, m, d] = dateKey.split("-");
      return {
        date: dateKey,
        label: `${d}/${m}`,
        visits: v.visits,
        uniqueIps: v.ips.size,
        logins: v.logins,
        failed: v.failed,
        guests: v.guests,
      };
    });

    const topIps = Array.from(ipMap.entries())
      .map(([ipAddress, info]) => {
        const block = activeBlockMap.get(ipAddress);
        return {
          ipAddress,
          count: info.count,
          logins: info.logins,
          failed: info.failed,
          unresolvedFailed: info.unresolvedFailed,
          guests: info.guests,
          isExternalOnly: info.users.size === 0,
          lastSeen: info.lastSeen.toISOString(),
          users: Array.from(info.users).slice(0, 5),
          blockedUntil: block?.blockedUntil ?? null,
          remainingBlockMinutes: block?.remainingMinutes ?? 0,
        };
      })
      .sort(
        (a, b) =>
          (b.blockedUntil ? 1 : 0) - (a.blockedUntil ? 1 : 0) ||
          b.unresolvedFailed - a.unresolvedFailed ||
          b.failed - a.failed ||
          b.count - a.count
      )
      .slice(0, 12);

    const topUsers = Array.from(userMap.values())
      .map((u) => ({
        userEmail: u.email,
        userName: u.name,
        count: u.count,
        logins: u.logins,
        lastIp: u.lastIp,
        lastSeen: u.lastSeen.toISOString(),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const enrichedLogs = logs.map((log) => {
      const block = activeBlockMap.get(log.ipAddress);
      return {
        ...log,
        reviewedAt: log.reviewedAt ? log.reviewedAt.toISOString() : null,
        createdAt: log.createdAt.toISOString(),
        blockedUntil: block?.blockedUntil ?? null,
        remainingBlockMinutes: block?.remainingMinutes ?? 0,
      };
    });

    return NextResponse.json({
      isAdmin,
      activeBlocks,
      summary: {
        totalVisits,
        todayVisits,
        uniqueIps: uniqueIpSet.size,
        uniqueUsers: uniqueUserSet.size,
        totalLogins,
        failedLogins,
        unresolvedFailedLogins,
        accidentalFailedLogins,
        illegalFailedLogins,
        activeBlockedCount: activeBlocks.length,
        todayFailedLogins,
        todayUnresolvedFailedLogins,
        guestVisits,
        todayGuestVisits,
        days,
      },
      dailySeries,
      topIps,
      topUsers,
      logs: enrichedLogs,
      pagination: {
        page,
        limit,
        total: totalFiltered,
        totalPages: Math.max(1, Math.ceil(totalFiltered / limit)),
      },
    });
  } catch (error) {
    console.error("Lỗi API GET /api/access-logs:", error);
    return NextResponse.json({ error: "Không thể tải dữ liệu giám sát truy cập." }, { status: 500 });
  }
}
