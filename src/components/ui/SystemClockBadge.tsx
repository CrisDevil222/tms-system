"use client";

import { useEffect, useState } from "react";
import { CalendarRange, Clock } from "lucide-react";

function formatShortYMD(ymd: string): string {
  const parts = ymd.split("-");
  if (parts.length !== 3) return ymd;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export default function SystemClockBadge({
  dateLimitWindow,
}: {
  dateLimitWindow: {
    min: string;
    max: string;
    today?: string;
    createMin?: string;
    createMax?: string;
  } | null;
}) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    const initTimer = setTimeout(updateClock, 0);
    const interval = setInterval(updateClock, 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(interval);
    };
  }, []);

  const timeText = now
    ? now.toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })
    : "--:--:--";

  const dateText = now
    ? now.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "--/--/----";

  const hasMutateRange = Boolean(dateLimitWindow?.createMin && dateLimitWindow?.createMax);

  return (
    <div className="flex items-center gap-2 text-[11px]">
      <span
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium tabular-nums"
        title="Ngày và giờ hiện tại trên đồng hồ hệ thống"
      >
        <Clock className="w-3 h-3 text-slate-500" />
        <span>{timeText}</span>
        <span className="text-slate-400">•</span>
        <span>{dateText}</span>
      </span>

      {dateLimitWindow && (
        <span
          className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 font-medium"
          title={`Xem chung: D-10 → D+7 (bao gồm hôm nay ${dateText})${
            hasMutateRange
              ? ` • Thêm/sửa/xóa: ${formatShortYMD(dateLimitWindow.createMin!)} → ${formatShortYMD(dateLimitWindow.createMax!)} (±1 tháng)`
              : dateLimitWindow.createMax
                ? ` • Thêm mới đến ${formatShortYMD(dateLimitWindow.createMax)}`
                : ""
          }`}
        >
          <CalendarRange className="w-3 h-3 text-amber-600" />
          <span>
            Xem: {formatShortYMD(dateLimitWindow.min)} → {formatShortYMD(dateLimitWindow.max)} (D-10 → D+7)
            {hasMutateRange && (
              <span className="hidden lg:inline text-amber-700">
                {" "}• Thêm/Sửa/Xóa: {formatShortYMD(dateLimitWindow.createMin!)} → {formatShortYMD(dateLimitWindow.createMax!)}
              </span>
            )}
          </span>
        </span>
      )}
    </div>
  );
}
