export const MAX_ADMIN_CONCURRENT_SESSIONS = 3;
export const MAX_DEFAULT_CONCURRENT_SESSIONS = 1;

interface RoleCheckUser {
  vaiTro?: string | null;
  vaiTroRef?: {
    laHeThong?: boolean | null;
    tenVaiTro?: string | null;
  } | null;
}

export function isAdminAccount(user: RoleCheckUser): boolean {
  const legacyRole = (user.vaiTro || "").trim().toLowerCase();
  const roleName = (user.vaiTroRef?.tenVaiTro || "").trim().toLowerCase();

  return (
    legacyRole === "admin" ||
    user.vaiTroRef?.laHeThong === true ||
    roleName === "admin" ||
    roleName === "quản trị viên (admin)"
  );
}

export function getMaxConcurrentSessions(user: RoleCheckUser): number {
  return isAdminAccount(user)
    ? MAX_ADMIN_CONCURRENT_SESSIONS
    : MAX_DEFAULT_CONCURRENT_SESSIONS;
}

export function parseActiveSessionTokens(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const seen = new Set<string>();
        const out: string[] = [];
        for (const item of parsed) {
          if (typeof item !== "string") continue;
          const token = item.trim();
          if (!token || seen.has(token)) continue;
          seen.add(token);
          out.push(token);
        }
        return out;
      }
    } catch {
      // Fallback to treating raw value as a single token
    }
  }

  return [trimmed];
}

export function serializeActiveSessionTokens(tokens: string[]): string | null {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const item of tokens) {
    const token = item.trim();
    if (!token || seen.has(token)) continue;
    seen.add(token);
    cleaned.push(token);
  }

  if (cleaned.length === 0) return null;
  if (cleaned.length === 1) return cleaned[0];
  return JSON.stringify(cleaned);
}

/**
 * Thêm sessionToken mới và chỉ giữ tối đa `maxSessions` phiên gần nhất (FIFO).
 */
export function registerSessionToken(
  existingRaw: string | null | undefined,
  newToken: string,
  maxSessions: number
): string {
  const limit = Math.max(1, maxSessions);
  if (limit === 1) {
    return newToken;
  }

  const current = parseActiveSessionTokens(existingRaw).filter((t) => t !== newToken);
  current.push(newToken);
  const kept = current.slice(-limit);
  return serializeActiveSessionTokens(kept) || newToken;
}

/**
 * Xóa đúng sessionToken của thiết bị đang đăng xuất để giải phóng slot đăng nhập.
 */
export function removeSessionToken(
  existingRaw: string | null | undefined,
  tokenToRemove: string | null | undefined
): string | null {
  if (!tokenToRemove) return existingRaw ?? null;
  const remaining = parseActiveSessionTokens(existingRaw).filter(
    (t) => t !== tokenToRemove
  );
  return serializeActiveSessionTokens(remaining);
}

export function isSessionTokenValid(
  activeSessionTokenRaw: string | null | undefined,
  tokenSession: string | null | undefined
): boolean {
  if (!activeSessionTokenRaw) return true;
  if (!tokenSession) return false;
  return parseActiveSessionTokens(activeSessionTokenRaw).includes(tokenSession);
}
