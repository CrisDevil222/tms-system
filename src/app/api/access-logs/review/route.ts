import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { isCurrentUserAdmin } from "@/lib/checkPermission";
import {
  IP_BLOCK_DURATION_MINUTES,
  blockIpForMinutes,
  isBlockableIp,
  unblockIp,
} from "@/lib/ipBlock";

export const dynamic = "force-dynamic";

type ReviewAction = "illegal_block" | "accidental_allow" | "unblock";

export async function POST(req: Request) {
  const isAdmin = await isCurrentUserAdmin();
  if (!isAdmin) {
    return NextResponse.json(
      { error: "Chỉ tài khoản Admin mới có quyền xử lý cảnh báo đăng nhập và chặn/gỡ chặn IP." },
      { status: 403 }
    );
  }

  try {
    const session = await auth();
    const reviewer =
      session?.user?.name?.trim() ||
      session?.user?.email?.trim() ||
      "Admin";

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Dữ liệu yêu cầu không hợp lệ." },
        { status: 400 }
      );
    }

    const action = body.action as ReviewAction;
    if (
      action !== "illegal_block" &&
      action !== "accidental_allow" &&
      action !== "unblock"
    ) {
      return NextResponse.json(
        { error: "Hành động xử lý không hợp lệ." },
        { status: 400 }
      );
    }

    const rawLogId = body.logId;
    const logId =
      typeof rawLogId === "number" && Number.isInteger(rawLogId) && rawLogId > 0
        ? rawLogId
        : undefined;
    const rawIp = typeof body.ipAddress === "string" ? body.ipAddress.trim() : "";
    const note =
      typeof body.note === "string" && body.note.trim()
        ? body.note.trim().slice(0, 300)
        : null;

    if (action === "unblock") {
      if (!isBlockableIp(rawIp)) {
        return NextResponse.json(
          { error: "Địa chỉ IP không hợp lệ để gỡ chặn." },
          { status: 400 }
        );
      }
      await unblockIp(rawIp);
      return NextResponse.json({
        success: true,
        action,
        ipAddress: rawIp,
        message: `Đã gỡ chặn IP ${rawIp}. Có thể đăng nhập lại bình thường.`,
      });
    }

    let targetLog = null;
    if (logId) {
      targetLog = await prisma.accessLog.findUnique({
        where: { id: logId },
        select: {
          id: true,
          ipAddress: true,
          eventType: true,
          userEmail: true,
        },
      });
      if (!targetLog) {
        return NextResponse.json(
          { error: "Không tìm thấy bản ghi cảnh báo này." },
          { status: 404 }
        );
      }
      if (targetLog.eventType !== "login_failed") {
        return NextResponse.json(
          { error: "Chỉ có thể đánh dấu các lượt đăng nhập sai / bất thường." },
          { status: 400 }
        );
      }
    }

    const targetIp = targetLog?.ipAddress?.trim() || rawIp;
    const now = new Date();

    if (action === "illegal_block") {
      if (!isBlockableIp(targetIp)) {
        return NextResponse.json(
          { error: "Không thể chặn địa chỉ IP không xác định (unknown)." },
          { status: 400 }
        );
      }

      const blockReason =
        note ||
        `Đánh dấu đăng nhập bất hợp pháp — chặn IP ${IP_BLOCK_DURATION_MINUTES} phút`;

      const blockRecord = await blockIpForMinutes(
        targetIp,
        IP_BLOCK_DURATION_MINUTES,
        {
          reason: blockReason,
          blockedBy: reviewer,
          sourceLogId: targetLog?.id ?? null,
        }
      );

      if (targetLog) {
        await prisma.accessLog.update({
          where: { id: targetLog.id },
          data: {
            reviewStatus: "illegal",
            reviewedBy: reviewer,
            reviewedAt: now,
            reviewNote: blockReason,
          },
        });
      } else {
        await prisma.accessLog.updateMany({
          where: {
            ipAddress: targetIp,
            eventType: "login_failed",
            reviewStatus: null,
          },
          data: {
            reviewStatus: "illegal",
            reviewedBy: reviewer,
            reviewedAt: now,
            reviewNote: blockReason,
          },
        });
      }

      return NextResponse.json({
        success: true,
        action,
        ipAddress: targetIp,
        blockedUntil: blockRecord.blockedUntil.toISOString(),
        durationMinutes: IP_BLOCK_DURATION_MINUTES,
        message: `Đã đánh dấu bất hợp pháp và chặn IP ${targetIp} trong ${IP_BLOCK_DURATION_MINUTES} phút.`,
      });
    }

    // action === "accidental_allow"
    const allowNote =
      note || "Đánh dấu đăng nhập nhầm (vô tình) — cho phép truy cập bình thường";

    if (targetLog) {
      await prisma.accessLog.update({
        where: { id: targetLog.id },
        data: {
          reviewStatus: "accidental",
          reviewedBy: reviewer,
          reviewedAt: now,
          reviewNote: allowNote,
        },
      });
    } else if (isBlockableIp(targetIp)) {
      await prisma.accessLog.updateMany({
        where: {
          ipAddress: targetIp,
          eventType: "login_failed",
          reviewStatus: null,
        },
        data: {
          reviewStatus: "accidental",
          reviewedBy: reviewer,
          reviewedAt: now,
          reviewNote: allowNote,
        },
      });
    } else {
      return NextResponse.json(
        { error: "Thiếu thông tin bản ghi hoặc địa chỉ IP cần xử lý." },
        { status: 400 }
      );
    }

    if (isBlockableIp(targetIp)) {
      await unblockIp(targetIp);
    }

    return NextResponse.json({
      success: true,
      action,
      ipAddress: targetIp,
      blockedUntil: null,
      message: isBlockableIp(targetIp)
        ? `Đã đánh dấu đăng nhập nhầm và cho phép IP ${targetIp} truy cập bình thường.`
        : "Đã đánh dấu đăng nhập nhầm.",
    });
  } catch (error) {
    console.error("Lỗi API POST /api/access-logs/review:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật trạng thái xử lý cảnh báo." },
      { status: 500 }
    );
  }
}
