import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { canCurrentUserAccessMonitor } from "@/lib/accessMonitor";

export const dynamic = "force-dynamic";

function toVietnamDateKey(date: Date): string {
  // UTC+7 offset for clean Vietnam calendar day grouping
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
    if (eventType === "login" || eventType === "page_view") {
      whereClause.eventType = eventType;
    }
    if (search) {
      whereClause.OR = [
        { ipAddress: { contains: search, mode: "insensitive" } },
        { userEmail: { contains: search, mode: "insensitive" } },
        { userName: { contains: search, mode: "insensitive" } },
        { path: { contains: search, mode: "insensitive" } },
      ];
    }

    const [totalFiltered, logs, allInRange] = await Promise.all([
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
          createdAt: true,
        },
      }),
      prisma.accessLog.findMany({
        where: { createdAt: { gte: since } },
        select: {
          ipAddress: true,
          userEmail: true,
          userName: true,
          eventType: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10000, // safety cap for lightweight dashboard aggregation
      }),
    ]);

    const todayKey = toVietnamDateKey(new Date());
    const uniqueIpSet = new Set<string>();
    const uniqueUserSet = new Set<string>();
    let totalLogins = 0;
    let todayVisits = 0;

    const dailyMap = new Map<string, { visits: number; ips: Set<string>; logins: number }>();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      dailyMap.set(toVietnamDateKey(d), { visits: 0, ips: new Set(), logins: 0 });
    }

    const ipMap = new Map<
      string,
      { count: number; logins: number; lastSeen: Date; users: Set<string> }
    >();
    const userMap = new Map<
      string,
      { email: string; name: string; count: number; logins: number; lastIp: string; lastSeen: Date }
    >();

    for (const row of allInRange) {
      uniqueIpSet.add(row.ipAddress);
      if (row.userEmail) uniqueUserSet.add(row.userEmail.toLowerCase());
      if (row.eventType === "login") totalLogins += 1;

      const dayKey = toVietnamDateKey(row.createdAt);
      if (dayKey === todayKey) todayVisits += 1;

      const bucket = dailyMap.get(dayKey);
      if (bucket) {
        bucket.visits += 1;
        bucket.ips.add(row.ipAddress);
        if (row.eventType === "login") bucket.logins += 1;
      }

      const ipEntry = ipMap.get(row.ipAddress) ?? {
        count: 0,
        logins: 0,
        lastSeen: row.createdAt,
        users: new Set<string>(),
      };
      ipEntry.count += 1;
      if (row.eventType === "login") ipEntry.logins += 1;
      if (row.createdAt > ipEntry.lastSeen) ipEntry.lastSeen = row.createdAt;
      if (row.userEmail) ipEntry.users.add(row.userEmail);
      ipMap.set(row.ipAddress, ipEntry);

      if (row.userEmail) {
        const key = row.userEmail.toLowerCase();
        const uEntry = userMap.get(key) ?? {
          email: row.userEmail,
          name: row.userName || row.userEmail,
          count: 0,
          logins: 0,
          lastIp: row.ipAddress,
          lastSeen: row.createdAt,
        };
        uEntry.count += 1;
        if (row.eventType === "login") uEntry.logins += 1;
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
      };
    });

    const topIps = Array.from(ipMap.entries())
      .map(([ipAddress, info]) => ({
        ipAddress,
        count: info.count,
        logins: info.logins,
        lastSeen: info.lastSeen.toISOString(),
        users: Array.from(info.users).slice(0, 5),
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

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

    return NextResponse.json({
      summary: {
        totalVisits: allInRange.length,
        todayVisits,
        uniqueIps: uniqueIpSet.size,
        uniqueUsers: uniqueUserSet.size,
        totalLogins,
        days,
      },
      dailySeries,
      topIps,
      topUsers,
      logs,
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
