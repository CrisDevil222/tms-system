export const COMPANY_EMAIL_DOMAIN = "@hunglien.com.vn";

const LOCAL_PART_REGEX = /^[a-z0-9._+-]+$/;

export function sanitizeEmailLocalPart(raw: string): string {
  const trimmed = raw.trim().toLowerCase();
  const atIndex = trimmed.indexOf("@");
  const local = atIndex >= 0 ? trimmed.slice(0, atIndex) : trimmed;
  return local.replace(/[^a-z0-9._+-]/g, "");
}

export function normalizeCompanyEmail(
  rawInput: string
): { email: string; error?: undefined } | { email?: undefined; error: string } {
  const trimmed = rawInput.trim().toLowerCase();
  if (!trimmed) {
    return { error: "Vui lòng nhập tên email đăng nhập" };
  }

  let localPart = trimmed;
  if (trimmed.includes("@")) {
    if (!trimmed.endsWith(COMPANY_EMAIL_DOMAIN)) {
      return { error: `Email bắt buộc phải sử dụng đuôi ${COMPANY_EMAIL_DOMAIN}` };
    }
    localPart = trimmed.slice(0, -COMPANY_EMAIL_DOMAIN.length);
  }

  if (!localPart || !LOCAL_PART_REGEX.test(localPart)) {
    return {
      error: `Phần tên trước ${COMPANY_EMAIL_DOMAIN} chỉ được chứa chữ thường không dấu, số và ký tự (., _, +, -)`,
    };
  }

  return { email: `${localPart}${COMPANY_EMAIL_DOMAIN}` };
}
