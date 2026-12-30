import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12; // Standard GCM nonce size
const FORMAT_PREFIX = "v1";

function getRawSecret(): string | null {
  const secret =
    process.env.PASSWORD_EXPORT_KEY?.trim() ||
    process.env.AUTH_SECRET?.trim() ||
    process.env.NEXTAUTH_SECRET?.trim() ||
    "";
  return secret.length > 0 ? secret : null;
}

function deriveKey(): Buffer | null {
  const secret = getRawSecret();
  if (!secret) return null;
  return crypto.createHash("sha256").update(`tms-password-export:${secret}`).digest();
}

export function isPasswordCryptoConfigured(): boolean {
  return getRawSecret() !== null;
}

/**
 * Mã hóa mật khẩu bằng AES-256-GCM để lưu bản sao khôi phục riêng cho tính năng
 * Admin xuất danh sách tài khoản/mật khẩu ra Excel.
 * Trả về `null` nếu thiếu biến môi trường khóa bí mật (không dùng khóa cứng).
 */
export function encryptExportPassword(plainPassword: string): string | null {
  if (!plainPassword) return null;
  const key = deriveKey();
  if (!key) return null;

  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plainPassword, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${FORMAT_PREFIX}:${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

/**
 * Giải mã bản sao mật khẩu AES-256-GCM.
 * Trả về `null` nếu không có dữ liệu, thiếu khóa hoặc sai khóa.
 */
export function decryptExportPassword(payload: string | null | undefined): string | null {
  if (!payload) return null;
  const key = deriveKey();
  if (!key) return null;

  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== FORMAT_PREFIX) return null;

  try {
    const iv = Buffer.from(parts[1], "base64");
    const authTag = Buffer.from(parts[2], "base64");
    const ciphertext = Buffer.from(parts[3], "base64");
    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
    return decrypted.toString("utf8");
  } catch {
    return null;
  }
}
