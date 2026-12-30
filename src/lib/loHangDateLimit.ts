export const LO_HANG_PAST_DAYS_LIMIT = 10; // D-10
export const LO_HANG_FUTURE_DAYS_LIMIT = 7; // D+7

export interface LoHangDateWindow {
  today: string; // YYYY-MM-DD (ngày D hiện tại theo giờ VN UTC+7)
  min: string;   // YYYY-MM-DD (D-10)
  max: string;   // YYYY-MM-DD (D+7)
  minDate: Date;
  maxDateExclusive: Date;
}

/**
 * Tính khoảng ngày D-10 đến D+7 (bao gồm ngày D hiện tại và hai mốc biên) theo giờ Việt Nam (UTC+7).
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

  return {
    today: todayDate.toISOString().slice(0, 10),
    min: minDate.toISOString().slice(0, 10),
    max: maxDateInclusive.toISOString().slice(0, 10),
    minDate,
    maxDateExclusive,
  };
}
