import prisma from "@/lib/prisma";

export const IP_BLOCK_DURATION_MINUTES = 30;

export function isBlockableIp(ipAddress?: string | null): boolean {
  if (!ipAddress) return false;
  const trimmed = ipAddress.trim().toLowerCase();
  return trimmed.length > 0 && trimmed !== "unknown";
}

export function getRemainingBlockMinutes(
  blockedUntil: Date | string,
  now: Date = new Date()
): number {
  const untilMs =
    blockedUntil instanceof Date
      ? blockedUntil.getTime()
      : new Date(blockedUntil).getTime();
  const diffMs = untilMs - now.getTime();
  if (diffMs <= 0) return 0;
  return Math.max(1, Math.ceil(diffMs / 60000));
}

export async function getActiveIpBlock(ipAddress: string) {
  if (!isBlockableIp(ipAddress)) return null;
  const normalized = ipAddress.trim();
  const record = await prisma.blockedIp.findUnique({
    where: { ipAddress: normalized },
  });
  if (!record) return null;
  if (record.blockedUntil <= new Date()) {
    // Expired block: clean up lazily in background
    void prisma.blockedIp.deleteMany({ where: { ipAddress: normalized } }).catch(() => {});
    return null;
  }
  return record;
}

export async function blockIpForMinutes(
  ipAddress: string,
  minutes: number = IP_BLOCK_DURATION_MINUTES,
  meta?: {
    reason?: string | null;
    blockedBy?: string | null;
    sourceLogId?: number | null;
  }
) {
  const normalized = ipAddress.trim();
  if (!isBlockableIp(normalized)) {
    throw new Error("Không thể chặn địa chỉ IP không xác định.");
  }
  const blockedUntil = new Date(Date.now() + minutes * 60 * 1000);
  return prisma.blockedIp.upsert({
    where: { ipAddress: normalized },
    create: {
      ipAddress: normalized,
      reason: meta?.reason ?? `Chặn IP ${minutes} phút do cảnh báo đăng nhập bất hợp pháp`,
      blockedBy: meta?.blockedBy ?? null,
      sourceLogId: meta?.sourceLogId ?? null,
      blockedUntil,
    },
    update: {
      reason: meta?.reason ?? `Chặn IP ${minutes} phút do cảnh báo đăng nhập bất hợp pháp`,
      blockedBy: meta?.blockedBy ?? null,
      sourceLogId: meta?.sourceLogId ?? null,
      blockedUntil,
    },
  });
}

export async function unblockIp(ipAddress: string) {
  if (!ipAddress) return { count: 0 };
  const normalized = ipAddress.trim();
  return prisma.blockedIp.deleteMany({
    where: { ipAddress: normalized },
  });
}

export async function getActiveBlockedIps() {
  const now = new Date();
  return prisma.blockedIp.findMany({
    where: { blockedUntil: { gt: now } },
    orderBy: { blockedUntil: "asc" },
  });
}
