import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { isSessionTokenValid } from "@/lib/sessionTokens";

/**
 * Đọc danh sách email được phép xem Giám sát truy cập từ biến môi trường `ACCESS_MONITOR_EMAILS`
 * (phân tách bằng dấu phẩy). KHÔNG lưu email thật trực tiếp trong mã nguồn công khai.
 */
export function getAccessMonitorAllowedEmails(): Set<string> {
  const raw = process.env.ACCESS_MONITOR_EMAILS || "";
  const emails = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return new Set(emails);
}

export function isUserAllowedAccessMonitor(user: {
  email?: string | null;
  vaiTro?: string | null;
  trangThai?: string | null;
  vaiTroRef?: { laHeThong?: boolean | null; tenVaiTro?: string | null } | null;
}): boolean {
  if (!user || user.trangThai === "khoa") return false;
  const emailLower = user.email?.trim().toLowerCase() ?? "";
  if (emailLower && getAccessMonitorAllowedEmails().has(emailLower)) return true;
  if (user.vaiTro?.toLowerCase() === "admin") return true;
  if (user.vaiTroRef?.laHeThong === true) return true;
  if (user.vaiTroRef?.tenVaiTro?.toLowerCase().includes("admin")) return true;
  return false;
}

export async function canCurrentUserAccessMonitor(): Promise<boolean> {
  try {
    const session = await auth();
    if (!session?.user?.id) return false;

    const userId = parseInt(session.user.id as string, 10);
    if (isNaN(userId)) return false;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { vaiTroRef: true },
    });

    if (!user || user.trangThai === "khoa") return false;

    const tokenSession = (session.user as any).sessionToken;
    if (!isSessionTokenValid(user.activeSessionToken, tokenSession)) {
      return false;
    }

    return isUserAllowedAccessMonitor(user);
  } catch (error) {
    console.error("Lỗi kiểm tra quyền Giám sát truy cập:", error);
    return false;
  }
}

export function extractClientIp(headersLike: Headers): string {
  const xff = headersLike.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headersLike.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const cfIp = headersLike.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  return "unknown";
}
