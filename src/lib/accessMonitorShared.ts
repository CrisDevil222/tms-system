/**
 * Pure client-safe allowlist helper (no server/prisma imports).
 */
export const ACCESS_MONITOR_ALLOWED_EMAILS = new Set<string>([
  "admin@hunglien.com.vn",
  "lienpham@hunglien.com.vn",
  "hungnguyenquang@hunglien.com.vn",
]);

export function isAccessMonitorAllowedClient(
  email?: string | null,
  vaiTro?: string | null
): boolean {
  if (vaiTro && vaiTro.toLowerCase() === "admin") return true;
  if (email && ACCESS_MONITOR_ALLOWED_EMAILS.has(email.trim().toLowerCase())) {
    return true;
  }
  return false;
}
