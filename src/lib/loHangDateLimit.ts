export const LO_HANG_PAST_DAYS_LIMIT = 10; // D-10 (xem chung)
export const LO_HANG_FUTURE_DAYS_LIMIT = 7; // D+7 (xem chung)
export const LO_HANG_PAST_MUTATE_MONTHS = 1; // -1 tháng (thêm/sửa/xóa tài khoản thường)
export const LO_HANG_FUTURE_CREATE_MONTHS = 1; // +1 tháng (thêm/sửa/xóa tài khoản thường)

export interface LoHangDateWindow {
  today: string;     // YYYY-MM-DD (ngày D hiện tại theo giờ VN UTC+7)
  min: string;       // YYYY-MM-DD (D-10 — phạm vi xem chung)
  max: string;       // YYYY-MM-DD (D+7 — phạm vi xem chung)
  createMin: string; // YYYY-MM-DD (-1 tháng lịch — thêm/sửa/xóa)
  createMax: string; // YYYY-MM-DD (+1 tháng lịch — thêm/sửa/xóa)
  minDate: Date;
  maxDateExclusive: Date;
  createMinDate: Date;
  createMaxDateExclusive: Date;
}

function addVnCalendarMonths(
  year: number,
  month: number,
  day: number,
  monthOffset: number
): Date {
  const totalMonths = year * 12 + month + monthOffset;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const daysInTargetMonth = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  return new Date(Date.UTC(targetYear, targetMonth, Math.min(day, daysInTargetMonth)));
}

/**
 * Tính khoảng ngày theo giờ Việt Nam (UTC+7):
 * - Xem chung: D-10 đến D+7 (bao gồm ngày D hiện tại và hai mốc biên)
 * - Thêm/sửa/xóa (tài khoản thường): từ -1 tháng lịch đến +1 tháng lịch so với ngày D
 */
export function getVnLoHangDateWindow(nowMs = Date.now()): LoHangDateWindow {
  const vnNow = new Date(nowMs + 7 * 60 * 60 * 1000);
  const vnYear = vnNow.getUTCFullYear();
  const vnMonth = vnNow.getUTCMonth();
  const vnDay = vnNow.getUTCDate();

  const todayDate = new Date(Date.UTC(vnYear, vnMonth, vnDay));
  const minDate = new Date(Date.UTC(vnYear, vnMonth, vnDay - LO_HANG_PAST_DAYS_LIMIT));
  const maxDateInclusive = new Date(Date.UTC(vnYear, vnMonth, vnDay + LO_HANG_FUTURE_DAYS_LIMIT));
  const maxDateExclusive = new Date(Date.UTC(vnYear, vnMonth, vnDay + LO_HANG_FUTURE_DAYS_LIMIT + 1));

  const createMinDate = addVnCalendarMonths(vnYear, vnMonth, vnDay, -LO_HANG_PAST_MUTATE_MONTHS);
  const createMaxDateInclusive = addVnCalendarMonths(vnYear, vnMonth, vnDay, LO_HANG_FUTURE_CREATE_MONTHS);
  const createMaxDateExclusive = new Date(
    Date.UTC(
      createMaxDateInclusive.getUTCFullYear(),
      createMaxDateInclusive.getUTCMonth(),
      createMaxDateInclusive.getUTCDate() + 1
    )
  );

  return {
    today: todayDate.toISOString().slice(0, 10),
    min: minDate.toISOString().slice(0, 10),
    max: maxDateInclusive.toISOString().slice(0, 10),
    createMin: createMinDate.toISOString().slice(0, 10),
    createMax: createMaxDateInclusive.toISOString().slice(0, 10),
    minDate,
    maxDateExclusive,
    createMinDate,
    createMaxDateExclusive,
  };
}

export function formatVnYmdToDmy(ymd: string): string {
  const parts = ymd.split("-");
  if (parts.length !== 3) return ymd;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
