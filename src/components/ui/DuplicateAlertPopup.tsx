"use client";

import { AlertTriangle, X } from "lucide-react";

export interface DuplicateAlertSummary {
  totalViolatingOrders: number;
  countsByField: {
    soToKhai: number;
    soBookBill: number;
    soChi: number;
    soSeal: number;
  };
}

export default function DuplicateAlertPopup({
  alert,
  visible,
  onClose,
}: {
  alert: DuplicateAlertSummary | null;
  visible: boolean;
  onClose: () => void;
}) {
  if (!visible || !alert || alert.totalViolatingOrders <= 0) return null;

  const fieldBadges = [
    { key: "soToKhai", label: "Số tờ khai", count: alert.countsByField.soToKhai },
    { key: "soBookBill", label: "Số bill / Booking", count: alert.countsByField.soBookBill },
    { key: "soChi", label: "Chi tiết hàng", count: alert.countsByField.soChi },
    { key: "soSeal", label: "Seal#", count: alert.countsByField.soSeal },
  ].filter((item) => item.count > 0);

  return (
    <div
      role="alert"
      className="fixed top-3 left-3 z-[60] max-w-sm w-[calc(100vw-24px)] bg-red-50 border-2 border-red-400 text-red-950 rounded-xl shadow-2xl p-3.5 animate-in fade-in slide-in-from-top-2 duration-200"
    >
      <div className="flex items-start gap-2.5">
        <div className="p-1.5 rounded-lg bg-red-100 text-red-600 flex-shrink-0 mt-0.5">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wide text-red-800 leading-snug">
              Cảnh báo sai lệch quản lý lô hàng
            </h4>
            <button
              type="button"
              onClick={onClose}
              className="p-0.5 rounded text-red-500 hover:text-red-800 hover:bg-red-100 transition-colors cursor-pointer flex-shrink-0"
              title="Đóng cảnh báo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-red-900 mt-1 leading-relaxed">
            Phát hiện{" "}
            <span className="font-bold text-red-700">
              {alert.totalViolatingOrders} lô hàng
            </span>{" "}
            đang bị trùng dữ liệu (Số tờ khai / Số bill / Chi tiết hàng / Seal#). Vui lòng kiểm tra các dòng được đánh dấu đỏ trong bảng.
          </p>
          {fieldBadges.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {fieldBadges.map((b) => (
                <span
                  key={b.key}
                  className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-red-100 text-red-800 border border-red-300"
                >
                  {b.label}: {b.count}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
