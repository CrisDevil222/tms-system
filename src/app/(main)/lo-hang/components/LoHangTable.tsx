"use client";
import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { format } from "date-fns";
import {
  MoreHorizontal,
  Edit,
  Trash2,
  Printer,
  Eye,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import clsx from "clsx";
import StatusBadge, { StatusType } from "@/components/ui/StatusBadge";
import { attachMouseDragScroll } from "@/hooks/useMouseDragScroll";

export type LoHangType = {
  id: number;
  ngayKeoVe: string | null;
  gioHenLay: string | null;
  saleName: string | null;
  maKhachHang: string | null;
  tenKhachHang: string | null;
  maChuyenGhep: string | null;
  trangThai: string;
  tenHangHoa: string;
  maLo: string;
  loaiCont: string | null;
  loaiXeYeuCau: string | null;
  loaiHangHoa?: string | null;
  soCong?: number | null;
  sdtLaiXeNhanh?: string | null;
  soToKhai?: string | null;
  soBookBill?: string | null;
  soChi?: string | null;
  soSeal?: string | null;
  isHangChiDinh?: boolean | null;
  duplicateFields?: string[];
  daiLy?: string | null;
  hangTau?: { id: number; tenHangTau: string } | null;
  cangNang?: { id: number; tenCang: string } | null;
  cangNangText?: string | null;
  diemDongTraHang?: string | null;
  cangHa?: { id: number; tenCang: string } | null;
  cangHaText?: string | null;
  laiXeName?: string | null;
  loaiNhaXeChuyen?: string | null;
  laiXeId?: number | null;
  romoocId?: number | null;
  xeId?: number | null;
  xe?: { id: number; bienSoXe: string } | null;
  bienSoXeNgoai?: string | null;
  tenNhaXeNgoai?: string | null;
  ghiChu?: string | null;
  [key: string]: any;
};

const TRANG_THAI_STATUS: Record<string, StatusType> = {
  "chua_gan_xe": "warning",
  "da_gan_xe": "info",
  "dang_van_chuyen": "info",
  "cat_mooc_ha_cont": "info",
  "hoan_tat": "success",
  "huy": "danger",
};

const TRANG_THAI_LABELS: Record<string, string> = {
  "chua_gan_xe": "Chưa gán xe",
  "da_gan_xe": "Đã gán xe",
  "dang_van_chuyen": "Đang vận chuyển",
  "cat_mooc_ha_cont": "Cắt mooc hạ cont",
  "hoan_tat": "Hoàn tất",
  "huy": "Hủy",
};

// ĐỘ RỘNG MẶC ĐỊNH CO DÃN VỪA KHÍT MÀN HÌNH 1920x1080 KHÔNG CẦN THANH CUỘN NGANG
const DEFAULT_COLUMN_WIDTHS: Record<string, number> = {
  stt: 30,              // STT
  ngayKeoVe: 66,        // Ngày KH
  gioHenLay: 36,        // Giờ KH
  tenKhachHang: 96,     // Tên KH
  loaiCont: 44,         // Loại xe
  loaiHangHoa: 68,      // Phân loại
  trangThai: 72,        // Trạng thái (Điều xe)
  soToKhai: 80,         // Số tờ khai
  soBookBill: 96,       // Bill/Booking
  soChi: 140,           // Chi tiết hàng/CON'T #
  soSeal: 66,           // SEAL #
  hangTau: 54,          // GW
  daiLy: 54,            // Hãng tàu
  cangNang: 64,         // Cảng nâng
  diemDongTraHang: 172, // Tuyến đường vận chuyển
  cangHa: 60,           // Cảng hạ
  tenNhaXeNgoai: 86,    // Nhà xe (+60% từ 54px)
  bienSoXeNgoai: 74,    // BKS
  laiXeName: 110,       // Tên lái xe (+30% từ 84px)
  sdtLaiXeNhanh: 92,    // SĐT lái xe
  demDetCy: 82,         // DEM/DET/CY
  saleName: 54,         // Sale
  ghiChu: 110,          // Ghi chú
};

const STORAGE_KEY_COL_WIDTHS = "tms_lo_hang_column_widths_v16";

function formatBienSoXe(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim().toUpperCase();
  const cleaned = trimmed.replace(/[\s.\-]+/g, "");
  const match5 = cleaned.match(/^(\d{2}[A-Z]{1,2})(\d{3})(\d{2})$/);
  if (match5) return `${match5[1]}-${match5[2]}.${match5[3]}`;
  const match4 = cleaned.match(/^(\d{2}[A-Z]{1,2})(\d{4})$/);
  if (match4) return `${match4[1]}-${match4[2]}`;
  return trimmed;
}

function formatPhoneDashed(phone: string | null | undefined): string {
  const raw = (phone || "").trim();
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return raw;
}

function InlineEditableCell({
  rowId,
  field,
  initialValue,
  placeholder,
  errorLabel,
  onSaved,
  isCompact,
  disabled = false,
  formatValue,
}: {
  rowId: number;
  field: "sdtLaiXeNhanh" | "demDetCy";
  initialValue?: string | null;
  placeholder: string;
  errorLabel: string;
  onSaved?: (newVal: string) => void;
  isCompact?: boolean;
  disabled?: boolean;
  formatValue?: (raw?: string | null) => string;
}) {
  const normalize = (v?: string | null) => (formatValue ? formatValue(v) : (v || "").trim());
  const [val, setVal] = useState(normalize(initialValue));
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setVal(normalize(initialValue));
  }, [initialValue]);

  const handleSave = async (newVal: string) => {
    const trimmed = normalize(newVal);
    if (trimmed === normalize(initialValue)) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/lo-hang/${rowId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: trimmed || null }),
      });
      if (res.ok) {
        setVal(trimmed);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2000);
        if (onSaved) onSaved(trimmed);
      } else {
        alert(`Lỗi khi lưu ${errorLabel}`);
      }
    } catch (e) {
      alert(`Lỗi kết nối khi lưu ${errorLabel}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="relative flex items-center w-full"
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
    >
      <input
        type="text"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            (e.target as HTMLInputElement).blur();
          }
        }}
        onBlur={() => { if (!disabled) handleSave(val); }}
        readOnly={disabled}
        disabled={disabled}
        placeholder={placeholder}
        className={clsx(
          "w-full px-1 rounded border transition-colors outline-none text-center text-[11px] leading-tight",
          isCompact ? "h-[19px] py-0" : "h-[22px] py-0.5",
          savedSuccess
            ? "border-green-500 bg-green-50 text-green-800 font-medium"
            : saving
              ? "border-blue-400 bg-blue-50 text-slate-500"
              : "border-gray-200 hover:border-gray-300 focus:border-blue-500 bg-white/70 focus:bg-white text-slate-800"
        )}
      />
      {saving && (
        <span className="absolute right-1 text-[9px] text-blue-600 animate-pulse">...</span>
      )}
      {savedSuccess && (
        <span className="absolute right-1 text-[9px] text-green-600 font-bold">✓</span>
      )}
    </div>
  );
}

interface LoHangTableProps {
  data?: LoHangType[];
  groupedData?: Record<string, LoHangType[]>;
  loading: boolean;
  mode?: "lo-hang" | "dieu-xe";
  onEdit?: (row: any) => void;
  onView?: (id: number) => void;
  onRefresh?: () => void;
  onRowClick?: (row: any) => void;
  onRowDoubleClick?: (row: any) => void;
  selectedRowId?: number;
  isCompact?: boolean;
  onDelete?: (id: number) => void;
  onPrint?: (id: number) => void;
  canEditPhone?: boolean;
}
export default function LoHangTable({
  data = [],
  groupedData,
  loading, 
  mode = "lo-hang",
  onEdit, 
  onView, 
  onRefresh, 
  onRowClick, 
  onRowDoubleClick,
  selectedRowId,
  isCompact = true,
  onDelete,
  onPrint,
  canEditPhone = true,
}: LoHangTableProps) {
  const [activeDropdown, setActiveDropdown] = useState<{
    row: LoHangType;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [resizingCol, setResizingCol] = useState<string | null>(null);
  const [hasHorizontalOverflow, setHasHorizontalOverflow] = useState(false);

  // Column Widths with LocalStorage persistence
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(DEFAULT_COLUMN_WIDTHS);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_COL_WIDTHS);
      if (saved) {
        const parsed = JSON.parse(saved);
        setColumnWidths(prev => ({ ...prev, ...parsed }));
      }
    } catch (e) { }
  }, []);

  const handleSaveWidths = (newWidths: Record<string, number>) => {
    try {
      localStorage.setItem(STORAGE_KEY_COL_WIDTHS, JSON.stringify(newWidths));
    } catch (e) { }
  };

  // Dragging state to prevent accidental row clicks after drag-scroll
  const isDraggingRef = useRef(false);

  // References for synchronized horizontal scrolling across sections
  const scrollContainersRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const cleanupFnsRef = useRef<Map<string, () => void>>(new Map());
  const resizeObserverRef = useRef<ResizeObserver | null>(null);
  const topScrollRef = useRef<HTMLDivElement>(null);
  const activeSourceRef = useRef<string | null>(null);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const totalTableWidth = useMemo(() => {
    return Object.keys(DEFAULT_COLUMN_WIDTHS).reduce((acc, key) => {
      if (key === "trangThai" && mode !== "dieu-xe") return acc;
      return acc + (columnWidths[key] || DEFAULT_COLUMN_WIDTHS[key]);
    }, 0);
  }, [columnWidths, mode]);

  const registerContainer = useCallback((groupName: string, el: HTMLDivElement | null) => {
    const existingCleanup = cleanupFnsRef.current.get(groupName);
    if (existingCleanup) {
      existingCleanup();
      cleanupFnsRef.current.delete(groupName);
    }

    if (groupName === "main" && resizeObserverRef.current) {
      resizeObserverRef.current.disconnect();
      resizeObserverRef.current = null;
    }

    if (el) {
      scrollContainersRef.current.set(groupName, el);
      const cleanup = attachMouseDragScroll(el, isDraggingRef, 1);
      cleanupFnsRef.current.set(groupName, cleanup);

      if (groupName === "main") {
        setHasHorizontalOverflow(totalTableWidth > el.clientWidth + 1);
        const ro = new ResizeObserver(() => {
          setHasHorizontalOverflow(totalTableWidth > el.clientWidth + 1);
        });
        ro.observe(el);
        resizeObserverRef.current = ro;
      }
    } else {
      scrollContainersRef.current.delete(groupName);
    }
  }, [totalTableWidth]);

  useEffect(() => {
    const mainEl = scrollContainersRef.current.get("main");
    if (mainEl) {
      setHasHorizontalOverflow(totalTableWidth > mainEl.clientWidth + 1);
    }
  }, [totalTableWidth]);

  // Synchronized scrolling
  const handleSyncScroll = (sourceGroup: string) => {
    if (activeSourceRef.current && activeSourceRef.current !== sourceGroup) {
      return;
    }

    activeSourceRef.current = sourceGroup;
    if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
    syncTimeoutRef.current = setTimeout(() => {
      activeSourceRef.current = null;
    }, 80);

    let left = 0;
    if (sourceGroup === "__top__") {
      left = topScrollRef.current ? topScrollRef.current.scrollLeft : 0;
    } else {
      const sourceEl = scrollContainersRef.current.get(sourceGroup);
      if (!sourceEl) return;
      left = sourceEl.scrollLeft;
    }

    if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
    rafIdRef.current = requestAnimationFrame(() => {
      scrollContainersRef.current.forEach((targetEl, groupName) => {
        if (groupName !== sourceGroup && targetEl) {
          targetEl.scrollLeft = left;
        }
      });
      if (sourceGroup !== "__top__" && topScrollRef.current) {
        topScrollRef.current.scrollLeft = left;
      }
    });
  };

  // Close dropdown on window scroll, table scroll, or resize
  useEffect(() => {
    const handleClose = () => {
      setActiveDropdown(null);
    };

    if (activeDropdown) {
      window.addEventListener("scroll", handleClose, true);
      window.addEventListener("resize", handleClose);
      return () => {
        window.removeEventListener("scroll", handleClose, true);
        window.removeEventListener("resize", handleClose);
      };
    }
  }, [activeDropdown]);

  // Enable Shift + Wheel horizontal scroll
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.shiftKey && e.deltaY !== 0) {
        scrollContainersRef.current.forEach((el) => {
          if (el.contains(e.target as Node)) {
            el.scrollLeft += e.deltaY * 0.8;
            e.preventDefault();
          }
        });
      }
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      window.removeEventListener("wheel", handleWheel);
      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
      if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
      if (resizeObserverRef.current) resizeObserverRef.current.disconnect();
      cleanupFnsRef.current.forEach((fn) => fn());
      cleanupFnsRef.current.clear();
    };
  }, []);

  // Resizable column dragging logic
  const startResize = (colKey: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const startX = e.clientX;
    const startWidth = columnWidths[colKey] || DEFAULT_COLUMN_WIDTHS[colKey] || 80;
    const minWidth = colKey === "stt" ? 28 : (colKey === "ngayKeoVe" || colKey === "gioHenLay" ? 45 : 35);

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    setResizingCol(colKey);

    let latestWidth = startWidth;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const delta = moveEvent.clientX - startX;
      const newWidth = Math.max(minWidth, Math.round(startWidth + delta));
      latestWidth = newWidth;
      setColumnWidths(prev => ({
        ...prev,
        [colKey]: newWidth
      }));
    };

    const onMouseUp = () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      setResizingCol(null);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);

      setColumnWidths(prev => {
        const updated = { ...prev, [colKey]: latestWidth };
        handleSaveWidths(updated);
        return updated;
      });
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  const handleOpenDropdown = (e: React.MouseEvent<HTMLButtonElement>, row: LoHangType) => {
    e.stopPropagation();
    if (activeDropdown?.row.id === row.id) {
      setActiveDropdown(null);
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const dropdownHeight = 175;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < dropdownHeight && rect.top > dropdownHeight;

    setActiveDropdown({
      row,
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left: Math.max(10, rect.right - 176),
      openUpward,
    });
  };

  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa lô hàng này?")) {
      const res = await fetch(`/api/lo-hang/${id}`, { method: "DELETE" });
      if (res.status === 403) {
        const json = await res.json();
        alert(json.error || "Bạn không có quyền thực hiện thao tác này");
        return;
      }
      if (res.ok && onRefresh) onRefresh();
    }
  };

  const handlePrint = async (id: number) => {
    try {
      const tplRes = await fetch("/api/mau-don-phieu");
      const tplData = await tplRes.json();
      const firstTemplate = tplData.data?.find((t: any) => t.loaiMau === "lenh_van_chuyen");

      if (!firstTemplate) {
        alert("Chưa có mẫu in lệnh vận chuyển nào trong hệ thống.");
        return;
      }

      const res = await fetch("/api/render-document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: firstTemplate.id,
          entityType: "LoHang",
          entityId: id,
        })
      });

      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      } else {
        alert("Lỗi khi render PDF");
      }
    } catch (e) {
      alert("Lỗi khi render PDF");
    }
  };

  // Dynamic sticky offsets (khóa cột từ STT đến hết Chi tiết hàng)
  const leftStt = 0;
  const leftNgay = leftStt + columnWidths.stt;
  const leftGio = leftNgay + columnWidths.ngayKeoVe;
  const leftTen = leftGio + columnWidths.gioHenLay;
  const leftLoaiXe = leftTen + columnWidths.tenKhachHang;
  const leftPhanLoai = leftLoaiXe + columnWidths.loaiCont;
  const leftTrangThai = leftPhanLoai + columnWidths.loaiHangHoa;
  const leftSoToKhai =
    mode === "dieu-xe"
      ? leftTrangThai + (columnWidths.trangThai || DEFAULT_COLUMN_WIDTHS.trangThai)
      : leftPhanLoai + columnWidths.loaiHangHoa;
  const leftBill = leftSoToKhai + columnWidths.soToKhai;
  const leftChiTiet = leftBill + columnWidths.soBookBill;

  const renderResizeHandle = (colKey: string) => {
    const isThisResizing = resizingCol === colKey;
    return (
      <div
        data-no-drag="true"
        className="no-drag absolute right-0 top-0 bottom-0 h-full w-[6px] bg-transparent cursor-col-resize select-none touch-none z-30 group/handle"
        onMouseDown={(e) => startResize(colKey, e)}
        onDoubleClick={(e) => {
          e.stopPropagation();
          const def = DEFAULT_COLUMN_WIDTHS[colKey];
          if (def) {
            setColumnWidths(prev => {
              const updated = { ...prev, [colKey]: def };
              handleSaveWidths(updated);
              return updated;
            });
          }
        }}
        title="Kéo để chỉnh độ rộng (nhấp đúp để đặt lại mặc định)"
      >
        <div
          className={clsx(
            "w-[2px] h-full ml-auto transition-opacity duration-150",
            isThisResizing
              ? "bg-blue-600 opacity-100"
              : "bg-blue-500 opacity-0 group-hover/handle:opacity-100 group-hover/th:opacity-100"
          )}
        />
      </div>
    );
  };

  const renderTableHeader = () => (
    <thead className="sticky top-0 z-30 bg-slate-100 text-slate-800 uppercase font-bold text-[11px] border-b border-gray-200 shadow-[0_1px_2px_rgba(0,0,0,0.05)]">
      <tr>
        {/* 1. STT */}
        <th
          style={{
            left: `${leftStt}px`,
            width: `${columnWidths.stt}px`,
            minWidth: `${columnWidths.stt}px`,
            maxWidth: `${columnWidths.stt}px`
          }}
          className="sticky bg-slate-100 z-40 px-1 py-1.5 text-center border-r border-gray-200 select-none relative group/th align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            STT
          </div>
          {renderResizeHandle("stt")}
        </th>

        {/* 2. Ngày KH */}
        <th
          style={{
            left: `${leftNgay}px`,
            width: `${columnWidths.ngayKeoVe}px`,
            minWidth: `${columnWidths.ngayKeoVe}px`,
            maxWidth: `${columnWidths.ngayKeoVe}px`
          }}
          className="sticky bg-slate-100 z-40 px-1 py-1.5 text-center border-r border-gray-200 select-none relative group/th align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Ngày KH
          </div>
          {renderResizeHandle("ngayKeoVe")}
        </th>

        {/* 3. Giờ KH */}
        <th
          style={{
            left: `${leftGio}px`,
            width: `${columnWidths.gioHenLay}px`,
            minWidth: `${columnWidths.gioHenLay}px`,
            maxWidth: `${columnWidths.gioHenLay}px`
          }}
          className="sticky bg-slate-100 z-40 px-1 py-1.5 text-center border-r border-gray-200 select-none relative group/th align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Giờ KH
          </div>
          {renderResizeHandle("gioHenLay")}
        </th>

        {/* 4. Tên KH */}
        <th
          style={{
            left: `${leftTen}px`,
            width: `${columnWidths.tenKhachHang}px`,
            minWidth: `${columnWidths.tenKhachHang}px`,
            maxWidth: `${columnWidths.tenKhachHang}px`
          }}
          className="sticky bg-slate-100 z-40 px-1.5 py-1.5 text-center border-r border-gray-200 select-none relative group/th align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Tên KH
          </div>
          {renderResizeHandle("tenKhachHang")}
        </th>

        {/* 5. Loại xe */}
        <th
          style={{
            left: `${leftLoaiXe}px`,
            width: `${columnWidths.loaiCont}px`,
            minWidth: `${columnWidths.loaiCont}px`,
            maxWidth: `${columnWidths.loaiCont}px`
          }}
          className="sticky bg-slate-100 z-40 px-1 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Loại xe
          </div>
          {renderResizeHandle("loaiCont")}
        </th>

        {/* 6. Phân loại */}
        <th
          style={{
            left: `${leftPhanLoai}px`,
            width: `${columnWidths.loaiHangHoa}px`,
            minWidth: `${columnWidths.loaiHangHoa}px`,
            maxWidth: `${columnWidths.loaiHangHoa}px`
          }}
          className="sticky bg-slate-100 z-40 px-1 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Phân loại
          </div>
          {renderResizeHandle("loaiHangHoa")}
        </th>

        {/* 6b. Trạng thái (chỉ màn Điều xe) */}
        {mode === "dieu-xe" && (
          <th
            style={{
              left: `${leftTrangThai}px`,
              width: `${columnWidths.trangThai || DEFAULT_COLUMN_WIDTHS.trangThai}px`,
              minWidth: `${columnWidths.trangThai || DEFAULT_COLUMN_WIDTHS.trangThai}px`,
              maxWidth: `${columnWidths.trangThai || DEFAULT_COLUMN_WIDTHS.trangThai}px`
            }}
            className="sticky bg-slate-100 z-40 px-1 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
          >
            <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
              Trạng thái
            </div>
            {renderResizeHandle("trangThai")}
          </th>
        )}

        {/* 7. Số tờ khai */}
        <th
          style={{
            left: `${leftSoToKhai}px`,
            width: `${columnWidths.soToKhai}px`,
            minWidth: `${columnWidths.soToKhai}px`,
            maxWidth: `${columnWidths.soToKhai}px`
          }}
          className="sticky bg-slate-100 z-40 px-1.5 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Số tờ khai
          </div>
          {renderResizeHandle("soToKhai")}
        </th>

        {/* 8. Bill/Booking */}
        <th
          style={{
            left: `${leftBill}px`,
            width: `${columnWidths.soBookBill}px`,
            minWidth: `${columnWidths.soBookBill}px`,
            maxWidth: `${columnWidths.soBookBill}px`
          }}
          className="sticky bg-slate-100 z-40 px-1.5 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Bill/Booking
          </div>
          {renderResizeHandle("soBookBill")}
        </th>

        {/* 9. Chi tiết hàng/CON'T # */}
        <th
          style={{
            left: `${leftChiTiet}px`,
            width: `${columnWidths.soChi}px`,
            minWidth: `${columnWidths.soChi}px`,
            maxWidth: `${columnWidths.soChi}px`
          }}
          className="sticky bg-slate-100 z-40 px-1.5 py-1.5 border-r-2 border-r-slate-300 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.08)] text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Chi tiết hàng/CON&apos;T #
          </div>
          {renderResizeHandle("soChi")}
        </th>

        {/* 10. SEAL # */}
        <th
          style={{
            width: `${columnWidths.soSeal}px`,
            minWidth: `${columnWidths.soSeal}px`,
            maxWidth: `${columnWidths.soSeal}px`
          }}
          className="relative z-10 bg-slate-100 px-1.5 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            SEAL #
          </div>
          {renderResizeHandle("soSeal")}
        </th>

        {/* 11. GW */}
        <th
          style={{
            width: `${columnWidths.hangTau}px`,
            minWidth: `${columnWidths.hangTau}px`,
            maxWidth: `${columnWidths.hangTau}px`
          }}
          className="relative z-10 bg-slate-100 px-1.5 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            GW
          </div>
          {renderResizeHandle("hangTau")}
        </th>

        {/* 12. Hãng tàu */}
        <th
          style={{
            width: `${columnWidths.daiLy}px`,
            minWidth: `${columnWidths.daiLy}px`,
            maxWidth: `${columnWidths.daiLy}px`
          }}
          className="relative z-10 bg-slate-100 px-1.5 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Hãng tàu
          </div>
          {renderResizeHandle("daiLy")}
        </th>

        {/* 13. Cảng nâng */}
        <th
          style={{
            width: `${columnWidths.cangNang}px`,
            minWidth: `${columnWidths.cangNang}px`,
            maxWidth: `${columnWidths.cangNang}px`
          }}
          className="relative z-10 bg-slate-100 px-1.5 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Cảng nâng
          </div>
          {renderResizeHandle("cangNang")}
        </th>

        {/* 13. Tuyến đường vận chuyển */}
        <th
          style={{
            width: `${columnWidths.diemDongTraHang}px`,
            minWidth: `${columnWidths.diemDongTraHang}px`,
            maxWidth: `${columnWidths.diemDongTraHang}px`
          }}
          className="relative z-10 bg-slate-100 px-1.5 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Tuyến đường vận chuyển
          </div>
          {renderResizeHandle("diemDongTraHang")}
        </th>

        {/* 15. Cảng hạ */}
        <th
          style={{
            width: `${columnWidths.cangHa}px`,
            minWidth: `${columnWidths.cangHa}px`,
            maxWidth: `${columnWidths.cangHa}px`
          }}
          className="relative z-10 bg-slate-100 px-1.5 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Cảng hạ
          </div>
          {renderResizeHandle("cangHa")}
        </th>

        {/* 16. Nhà xe */}
        <th
          style={{
            width: `${columnWidths.tenNhaXeNgoai}px`,
            minWidth: `${columnWidths.tenNhaXeNgoai}px`,
            maxWidth: `${columnWidths.tenNhaXeNgoai}px`
          }}
          className="relative z-10 bg-slate-100 px-1 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Nhà xe
          </div>
          {renderResizeHandle("tenNhaXeNgoai")}
        </th>

        {/* 16. BKS */}
        <th
          style={{
            width: `${columnWidths.bienSoXeNgoai}px`,
            minWidth: `${columnWidths.bienSoXeNgoai}px`,
            maxWidth: `${columnWidths.bienSoXeNgoai}px`
          }}
          className="relative z-10 bg-slate-100 px-1 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            BKS
          </div>
          {renderResizeHandle("bienSoXeNgoai")}
        </th>

        {/* 17. Tên lái xe */}
        <th
          style={{
            width: `${columnWidths.laiXeName}px`,
            minWidth: `${columnWidths.laiXeName}px`,
            maxWidth: `${columnWidths.laiXeName}px`
          }}
          className="relative z-10 bg-slate-100 px-1.5 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Tên lái xe
          </div>
          {renderResizeHandle("laiXeName")}
        </th>

        {/* 18. SĐT lái xe */}
        <th
          style={{
            width: `${columnWidths.sdtLaiXeNhanh}px`,
            minWidth: `${columnWidths.sdtLaiXeNhanh}px`,
            maxWidth: `${columnWidths.sdtLaiXeNhanh}px`
          }}
          className="relative z-10 bg-slate-100 px-1 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            SĐT lái xe
          </div>
          {renderResizeHandle("sdtLaiXeNhanh")}
        </th>

        {/* 19. DEM/DET/CY */}
        <th
          style={{
            width: `${columnWidths.demDetCy || DEFAULT_COLUMN_WIDTHS.demDetCy}px`,
            minWidth: `${columnWidths.demDetCy || DEFAULT_COLUMN_WIDTHS.demDetCy}px`,
            maxWidth: `${columnWidths.demDetCy || DEFAULT_COLUMN_WIDTHS.demDetCy}px`
          }}
          className="relative z-10 bg-slate-100 px-1 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            DEM/DET/CY
          </div>
          {renderResizeHandle("demDetCy")}
        </th>

        {/* 20. Ghi chú */}
        <th
          style={{
            width: `${columnWidths.ghiChu}px`,
            minWidth: `${columnWidths.ghiChu}px`,
            maxWidth: `${columnWidths.ghiChu}px`,
          }}
          className="relative z-10 bg-slate-100 px-1.5 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Ghi chú
          </div>
          {renderResizeHandle("ghiChu")}
        </th>

        {/* 21. Sale */}
        <th
          style={{
            width: `${columnWidths.saleName}px`,
            minWidth: `${columnWidths.saleName}px`,
            maxWidth: `${columnWidths.saleName}px`
          }}
          className="relative z-10 bg-slate-100 px-1 py-1.5 border-r border-gray-200 text-center group/th select-none align-middle"
        >
          <div className="w-full text-center whitespace-normal break-words leading-tight flex items-center justify-center min-h-[24px] px-0.5">
            Sale
          </div>
          {renderResizeHandle("saleName")}
        </th>
      </tr>
    </thead>
  );

  const renderRow = (row: LoHangType, index: number) => {
    const isSelected = row.id === selectedRowId;
    const dupFields = row.duplicateFields || [];
    const isDupSeal = dupFields.includes("soSeal");
    const hasDuplicate = isDupSeal;
    const isChiDinh = Boolean(row.isHangChiDinh);
    const cellPy = isCompact ? "py-[2px]" : "py-1";

    const solidStickyBg = isSelected
      ? "bg-blue-100"
      : hasDuplicate
      ? "bg-red-50 group-hover:bg-red-100"
      : isChiDinh
      ? "bg-yellow-100 group-hover:bg-yellow-200/80"
      : (index % 2 === 0 ? "bg-white group-hover:bg-slate-100" : "bg-slate-50 group-hover:bg-slate-100");

    const rowBg = isSelected
      ? "bg-blue-100"
      : hasDuplicate
      ? "bg-red-50/90 hover:bg-red-100"
      : isChiDinh
      ? "bg-yellow-100/80 hover:bg-yellow-200/80"
      : (index % 2 === 0 ? "bg-white hover:bg-slate-100" : "bg-slate-50 hover:bg-slate-100");

    return (
      <tr
        key={row.id} data-malo={row.maLo}
        className={clsx(
          "cursor-pointer group",
          rowBg
        )}
        onClick={() => {
          if (isDraggingRef.current) return;
          if (onRowClick) onRowClick(row);
        }}
        onDoubleClick={() => {
          if (isDraggingRef.current) return;
          if (onRowDoubleClick) onRowDoubleClick(row);
        }}
      >
        {/* 1. STT */}
        <td
          style={{
            left: `${leftStt}px`,
            width: `${columnWidths.stt}px`,
            minWidth: `${columnWidths.stt}px`,
            maxWidth: `${columnWidths.stt}px`
          }}
          className={clsx(
            "sticky z-20 px-1 text-center font-semibold border-r border-gray-200 select-none overflow-hidden whitespace-nowrap",
            hasDuplicate
              ? "text-red-700 border-l-4 border-l-red-500"
              : isChiDinh
              ? "text-amber-800 border-l-4 border-l-amber-400"
              : "text-slate-600",
            solidStickyBg,
            cellPy
          )}
          title={hasDuplicate ? "Lô hàng bị trùng dữ liệu (SEAL #)" : undefined}
        >
          {index + 1}
        </td>

        {/* 2. Ngày kế hoạch */}
        <td
          style={{
            left: `${leftNgay}px`,
            width: `${columnWidths.ngayKeoVe}px`,
            minWidth: `${columnWidths.ngayKeoVe}px`,
            maxWidth: `${columnWidths.ngayKeoVe}px`
          }}
          className={clsx(
            "sticky z-20 px-1 text-slate-700 border-r border-gray-200 select-none whitespace-nowrap text-center overflow-hidden",
            solidStickyBg,
            cellPy
          )}
        >
          {row.ngayKeoVe ? format(new Date(row.ngayKeoVe), "dd/MM/yyyy") : "-"}
        </td>

        {/* 3. Giờ kế hoạch */}
        <td
          style={{
            left: `${leftGio}px`,
            width: `${columnWidths.gioHenLay}px`,
            minWidth: `${columnWidths.gioHenLay}px`,
            maxWidth: `${columnWidths.gioHenLay}px`
          }}
          className={clsx(
            "sticky z-20 px-1 font-medium text-slate-700 border-r border-gray-200 select-none whitespace-nowrap text-center overflow-hidden",
            solidStickyBg,
            cellPy
          )}
        >
          {row.gioHenLay || "-"}
        </td>

        {/* 4. Tên KH */}
        <td
          style={{
            left: `${leftTen}px`,
            width: `${columnWidths.tenKhachHang}px`,
            minWidth: `${columnWidths.tenKhachHang}px`,
            maxWidth: `${columnWidths.tenKhachHang}px`
          }}
          className={clsx(
            "sticky z-20 px-1.5 font-semibold text-slate-800 border-r border-gray-200 whitespace-nowrap overflow-hidden text-ellipsis",
            solidStickyBg,
            cellPy
          )}
          title={(row.tenKhachHang || "").toUpperCase()}
        >
          {row.tenKhachHang ? row.tenKhachHang.toUpperCase() : "-"}
        </td>

        {/* 5. Loại xe */}
        <td
          style={{
            left: `${leftLoaiXe}px`,
            width: `${columnWidths.loaiCont}px`,
            minWidth: `${columnWidths.loaiCont}px`,
            maxWidth: `${columnWidths.loaiCont}px`
          }}
          className={clsx(
            "sticky z-20 px-1 border-r border-gray-200 whitespace-nowrap text-center font-medium text-slate-700 overflow-hidden text-ellipsis",
            solidStickyBg,
            cellPy
          )}
        >
          {row.loaiCont || "-"}
        </td>

        {/* 6. Phân loại */}
        <td
          style={{
            left: `${leftPhanLoai}px`,
            width: `${columnWidths.loaiHangHoa}px`,
            minWidth: `${columnWidths.loaiHangHoa}px`,
            maxWidth: `${columnWidths.loaiHangHoa}px`
          }}
          className={clsx(
            "sticky z-20 px-1 border-r border-gray-200 whitespace-nowrap text-center overflow-hidden",
            solidStickyBg,
            cellPy
          )}
        >
          {(row.loaiCont || "").trim() === "-" ? (
            <span className="text-slate-500">-</span>
          ) : (() => {
            const lh = (row.loaiHang || "").trim().toLowerCase();

            if (lh === "nhapfcl") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  Nhập FCL
                </span>
              );
            }
            if (lh === "nhaplcl") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                  Nhập LCL
                </span>
              );
            }
            if (lh === "nhap" || lh === "nhap l") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  Nhập
                </span>
              );
            }
            if (lh === "xuatfcl") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Xuất FCL
                </span>
              );
            }
            if (lh === "xuatlcl") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-teal-50 text-teal-700 border border-teal-200">
                  Xuất LCL
                </span>
              );
            }
            if (lh === "xuat" || lh === "xuat l") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Xuất
                </span>
              );
            }
            if (lh === "noidia") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                  Nội địa
                </span>
              );
            }
            if (lh === "chuyenkho") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                  Chuyển kho
                </span>
              );
            }
            if (lh === "chidinh") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  Chỉ định
                </span>
              );
            }
            if (lh === "nhapair") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Nhập AIR
                </span>
              );
            }
            if (lh === "xuatair") {
              return (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200">
                  Xuất AIR
                </span>
              );
            }
            return (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                Khác
              </span>
            );
          })()}
        </td>

        {/* 6b. Trạng thái gán xe (chỉ màn Điều xe) */}
        {mode === "dieu-xe" && (
          <td
            style={{
              left: `${leftTrangThai}px`,
              width: `${columnWidths.trangThai || DEFAULT_COLUMN_WIDTHS.trangThai}px`,
              minWidth: `${columnWidths.trangThai || DEFAULT_COLUMN_WIDTHS.trangThai}px`,
              maxWidth: `${columnWidths.trangThai || DEFAULT_COLUMN_WIDTHS.trangThai}px`
            }}
            className={clsx(
              "sticky z-20 px-1 border-r border-gray-200 whitespace-nowrap text-center overflow-hidden",
              solidStickyBg,
              cellPy
            )}
          >
            {row.trangThai === "chua_gan_xe" ? (
              <span className="inline-flex items-center px-1 py-0.5 rounded font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                Chưa gán xe
              </span>
            ) : (
              <span className="inline-flex items-center px-1 py-0.5 rounded font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Đã gán xe
              </span>
            )}
          </td>
        )}

        {/* 7. Số tờ khai */}
        <td
          style={{
            left: `${leftSoToKhai}px`,
            width: `${columnWidths.soToKhai}px`,
            minWidth: `${columnWidths.soToKhai}px`,
            maxWidth: `${columnWidths.soToKhai}px`
          }}
          className={clsx(
            "sticky z-20 px-1.5 border-r border-gray-200 whitespace-nowrap overflow-hidden text-ellipsis text-slate-700",
            solidStickyBg,
            cellPy
          )}
          title={row.soToKhai || ""}
        >
          {row.soToKhai || "-"}
        </td>

        {/* 8. Bill/Booking */}
        <td
          style={{
            left: `${leftBill}px`,
            width: `${columnWidths.soBookBill}px`,
            minWidth: `${columnWidths.soBookBill}px`,
            maxWidth: `${columnWidths.soBookBill}px`
          }}
          className={clsx(
            "sticky z-20 px-1.5 border-r border-gray-200 whitespace-nowrap overflow-hidden text-ellipsis text-slate-700",
            solidStickyBg,
            cellPy
          )}
          title={row.soBookBill || ""}
        >
          {row.soBookBill || "-"}
        </td>

        {/* 9. Chi tiết hàng/CON'T # */}
        <td
          style={{
            left: `${leftChiTiet}px`,
            width: `${columnWidths.soChi}px`,
            minWidth: `${columnWidths.soChi}px`,
            maxWidth: `${columnWidths.soChi}px`
          }}
          className={clsx(
            "sticky z-20 px-1.5 border-r-2 border-r-slate-300 shadow-[2px_0_4px_-1px_rgba(0,0,0,0.08)] whitespace-nowrap overflow-hidden text-ellipsis text-slate-700",
            solidStickyBg,
            cellPy
          )}
          title={row.soChi || ""}
        >
          {row.soChi || "-"}
        </td>

        {/* 10. SEAL # */}
        <td
          style={{
            width: `${columnWidths.soSeal}px`,
            minWidth: `${columnWidths.soSeal}px`,
            maxWidth: `${columnWidths.soSeal}px`
          }}
          className={clsx(
            "relative z-0 px-1.5 border-r border-gray-200 whitespace-nowrap overflow-hidden text-ellipsis",
            isDupSeal ? "bg-red-100 text-red-800 font-bold" : "text-slate-700",
            cellPy
          )}
          title={isDupSeal ? `Trùng SEAL #: ${row.soSeal || ""}` : (row.soSeal || "")}
        >
          {row.soSeal || "-"}
        </td>

        {/* 11. GW (dùng dữ liệu Hãng tàu daiLy) */}
        <td
          style={{
            width: `${columnWidths.hangTau}px`,
            minWidth: `${columnWidths.hangTau}px`,
            maxWidth: `${columnWidths.hangTau}px`
          }}
          className={clsx("relative z-0 px-1.5 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis", cellPy)}
          title={row.daiLy || ""}
        >
          {row.daiLy || "-"}
        </td>

        {/* 12. Hãng tàu (dùng dữ liệu GW hangTau) */}
        <td
          style={{
            width: `${columnWidths.daiLy}px`,
            minWidth: `${columnWidths.daiLy}px`,
            maxWidth: `${columnWidths.daiLy}px`
          }}
          className={clsx("relative z-0 px-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis", cellPy)}
          title={row.hangTau?.tenHangTau || ""}
        >
          {row.hangTau?.tenHangTau || "-"}
        </td>

        {/* 13. Cảng nâng */}
        <td
          style={{
            width: `${columnWidths.cangNang}px`,
            minWidth: `${columnWidths.cangNang}px`,
            maxWidth: `${columnWidths.cangNang}px`
          }}
          className={clsx("relative z-0 px-1.5 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis", cellPy)}
          title={row.cangNang?.tenCang || row.cangNangText || ""}
        >
          {row.cangNang?.tenCang || row.cangNangText || "-"}
        </td>

        {/* 14. Địa Chỉ Giao Nhận Hàng */}
        <td
          style={{
            width: `${columnWidths.diemDongTraHang}px`,
            minWidth: `${columnWidths.diemDongTraHang}px`,
            maxWidth: `${columnWidths.diemDongTraHang}px`
          }}
          className={clsx("relative z-0 px-1.5 border-r border-gray-200 text-slate-700 overflow-hidden leading-tight", cellPy)}
          title={row.diemDongTraHang || ""}
        >
          <div className="line-clamp-2 break-words text-[11px] leading-tight">
            {row.diemDongTraHang || "-"}
          </div>
        </td>

        {/* 15. Cảng hạ */}
        <td
          style={{
            width: `${columnWidths.cangHa}px`,
            minWidth: `${columnWidths.cangHa}px`,
            maxWidth: `${columnWidths.cangHa}px`
          }}
          className={clsx("relative z-0 px-1.5 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis", cellPy)}
          title={row.cangHa?.tenCang || row.cangHaText || ""}
        >
          {row.cangHa?.tenCang || row.cangHaText || "-"}
        </td>

        {/* 16. Nhà xe */}
        <td
          style={{
            width: `${columnWidths.tenNhaXeNgoai}px`,
            minWidth: `${columnWidths.tenNhaXeNgoai}px`,
            maxWidth: `${columnWidths.tenNhaXeNgoai}px`
          }}
          className={clsx("relative z-0 px-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis", cellPy)}
          title={(() => {
            const nhaXeDisplay =
              row.tenNhaXeNgoai?.trim() ||
              (row.loaiNhaXeChuyen !== "thue_ngoai" &&
              (row.xeId || row.laiXeId || row.romoocId || row.trangThai !== "chua_gan_xe")
                ? "VTHL"
                : "");
            return nhaXeDisplay;
          })()}
        >
          {row.tenNhaXeNgoai?.trim() ||
            (row.loaiNhaXeChuyen !== "thue_ngoai" &&
            (row.xeId || row.laiXeId || row.romoocId || row.trangThai !== "chua_gan_xe")
              ? "VTHL"
              : "-")}
        </td>

        {/* 17. Biển số xe */}
        <td
          style={{
            width: `${columnWidths.bienSoXeNgoai}px`,
            minWidth: `${columnWidths.bienSoXeNgoai}px`,
            maxWidth: `${columnWidths.bienSoXeNgoai}px`
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap font-medium text-slate-800 overflow-hidden text-ellipsis"
          title={formatBienSoXe(row.xe?.bienSoXe || row.bienSoXeNgoai)}
        >
          {formatBienSoXe(row.xe?.bienSoXe || row.bienSoXeNgoai) || (row.loaiXeYeuCau === "xe_dau_keo" ? "Đầu kéo" : row.loaiXeYeuCau === "xe_tai" ? "Xe tải" : "-")}
        </td>

        {/* 17. Lái xe */}
        <td
          style={{
            width: `${columnWidths.laiXeName}px`,
            minWidth: `${columnWidths.laiXeName}px`,
            maxWidth: `${columnWidths.laiXeName}px`
          }}
          className={clsx("relative z-0 px-1.5 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis", cellPy)}
          title={row.laiXeName || ""}
        >
          {row.laiXeName || "-"}
        </td>

        {/* 18. SĐT Lái Xe */}
        <td
          style={{
            width: `${columnWidths.sdtLaiXeNhanh}px`,
            minWidth: `${columnWidths.sdtLaiXeNhanh}px`,
            maxWidth: `${columnWidths.sdtLaiXeNhanh}px`
          }}
          className={clsx("relative z-0 px-1 border-r border-gray-200 whitespace-nowrap overflow-hidden", isCompact ? "py-0" : "py-0.5")}
        >
          <InlineEditableCell
            rowId={row.id}
            field="sdtLaiXeNhanh"
            initialValue={row.sdtLaiXeNhanh}
            placeholder="SĐT..."
            errorLabel="SĐT lái xe"
            formatValue={formatPhoneDashed}
            onSaved={(newVal) => {
              row.sdtLaiXeNhanh = newVal;
            }}
            isCompact={isCompact}
            disabled={!canEditPhone}
          />
        </td>

        {/* 19. DEM/DET/CY */}
        <td
          style={{
            width: `${columnWidths.demDetCy || DEFAULT_COLUMN_WIDTHS.demDetCy}px`,
            minWidth: `${columnWidths.demDetCy || DEFAULT_COLUMN_WIDTHS.demDetCy}px`,
            maxWidth: `${columnWidths.demDetCy || DEFAULT_COLUMN_WIDTHS.demDetCy}px`
          }}
          className={clsx("relative z-0 px-1 border-r border-gray-200 whitespace-nowrap overflow-hidden", isCompact ? "py-0" : "py-0.5")}
        >
          <InlineEditableCell
            rowId={row.id}
            field="demDetCy"
            initialValue={row.demDetCy}
            placeholder="DEM/DET/CY..."
            errorLabel="DEM/DET/CY"
            onSaved={(newVal) => {
              row.demDetCy = newVal;
            }}
            isCompact={isCompact}
            disabled={!canEditPhone}
          />
        </td>

        {/* 20. Ghi chú */}
        <td
          style={{
            width: `${columnWidths.ghiChu}px`,
            minWidth: `${columnWidths.ghiChu}px`,
            maxWidth: `${columnWidths.ghiChu}px`,
          }}
          className={clsx("relative z-0 px-1.5 border-r border-gray-200 whitespace-nowrap overflow-hidden text-ellipsis text-slate-600", cellPy)}
          title={(() => {
            const rawGhiChu = row.ghiChu?.trim() || "";
            return /^Đã (cập nhật )?(gán|ghép) xe qua Điều xe$/i.test(rawGhiChu) ? "" : rawGhiChu;
          })()}
        >
          {(() => {
            const rawGhiChu = row.ghiChu?.trim() || "";
            return (/^Đã (cập nhật )?(gán|ghép) xe qua Điều xe$/i.test(rawGhiChu) ? "" : rawGhiChu) || "-";
          })()}
        </td>

        {/* 21. Sale */}
        <td
          style={{
            width: `${columnWidths.saleName}px`,
            minWidth: `${columnWidths.saleName}px`,
            maxWidth: `${columnWidths.saleName}px`
          }}
          className={clsx("relative z-0 px-1 border-r border-gray-200 whitespace-nowrap text-slate-600 overflow-hidden text-ellipsis", cellPy)}
          title={row.saleName || ""}
        >
          {row.saleName || "-"}
        </td>
      </tr>
    );
  };

  const totalRowsCount = data.length;

  if (loading) {
    return (
      <div className="bg-white rounded-b-lg shadow-sm border border-t-0 p-12 text-center text-gray-500">
        <div className="flex items-center justify-center font-medium">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-2"></div>
          Đang tải dữ liệu lô hàng...
        </div>
      </div>
    );
  }

  if (totalRowsCount === 0) {
    return (
      <div className="bg-white rounded-b-lg shadow-sm border border-t-0 p-12 text-center text-gray-500 font-medium">
        Không tìm thấy lô hàng nào phù hợp
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden lo-hang-excel-table-container">
      {/* SCOPED FONT & ĐƯỜNG KẺ BẢNG EXCEL CHO TOÀN BỘ BẢNG DỮ LIỆU */}
      <style dangerouslySetInnerHTML={{
        __html: `
        .lo-hang-excel-table-container table,
        .lo-hang-excel-table-container th,
        .lo-hang-excel-table-container td,
        .lo-hang-excel-table-container td span,
        .lo-hang-excel-table-container th span,
        .lo-hang-excel-table-container input {
          font-family: "Times New Roman", Times, serif !important;
          font-size: 11px !important;
          line-height: 1.25 !important;
        }
        .lo-hang-excel-table-container th {
          font-weight: 700 !important;
          border-right: 1px solid #cbd5e1 !important;
          border-bottom: 1px solid #94a3b8 !important;
        }
        .lo-hang-excel-table-container td {
          border-right: 1px solid #cbd5e1 !important;
          border-bottom: 1px solid #cbd5e1 !important;
        }
        .lo-hang-excel-table-container th:last-child,
        .lo-hang-excel-table-container td:last-child {
          border-right: none !important;
        }
      `}} />

      {/* THANH CUỘN NGANG TRÊN (TOP SCROLLBAR - CHỈ HIỆN KHI CẦN CUỘN NGANG) */}
      <div
        ref={topScrollRef}
        onScroll={() => handleSyncScroll("__top__")}
        className={clsx(
          "w-full overflow-x-auto overflow-y-hidden custom-scrollbar h-2 bg-slate-100 border border-gray-200 rounded cursor-pointer select-none flex-shrink-0 mb-0.5",
          !hasHorizontalOverflow && "hidden"
        )}
      >
        <div style={{ width: `${totalTableWidth}px`, height: "1px" }} />
      </div>

      {/* VÙNG CUỘN CHÍNH CHO BẢNG THỐNG NHẤT */}
      <div className="flex-1 min-h-0 bg-white rounded border border-slate-300 shadow-sm overflow-hidden flex flex-col">
        <div
          ref={(el) => registerContainer("main", el)}
          onScroll={() => handleSyncScroll("main")}
          className="flex-1 min-h-0 w-full overflow-auto custom-scrollbar cursor-grab [contain:paint] [will-change:scroll-position] [transform:translateZ(0)]"
        >
          <table
            style={{
              minWidth: `${totalTableWidth}px`,
              width: `${totalTableWidth}px`,
            }}
            className="text-left table-fixed border-separate border-spacing-0"
          >
            <colgroup>
              <col style={{ width: `${columnWidths.stt}px` }} />
              <col style={{ width: `${columnWidths.ngayKeoVe}px` }} />
              <col style={{ width: `${columnWidths.gioHenLay}px` }} />
              <col style={{ width: `${columnWidths.tenKhachHang}px` }} />
              <col style={{ width: `${columnWidths.loaiCont}px` }} />
              <col style={{ width: `${columnWidths.loaiHangHoa}px` }} />
              {mode === "dieu-xe" && (
                <col style={{ width: `${columnWidths.trangThai || DEFAULT_COLUMN_WIDTHS.trangThai}px` }} />
              )}
              <col style={{ width: `${columnWidths.soToKhai}px` }} />
              <col style={{ width: `${columnWidths.soBookBill}px` }} />
              <col style={{ width: `${columnWidths.soChi}px` }} />
              <col style={{ width: `${columnWidths.soSeal}px` }} />
              <col style={{ width: `${columnWidths.hangTau}px` }} />
              <col style={{ width: `${columnWidths.daiLy}px` }} />
              <col style={{ width: `${columnWidths.cangNang}px` }} />
              <col style={{ width: `${columnWidths.diemDongTraHang}px` }} />
              <col style={{ width: `${columnWidths.cangHa}px` }} />
              <col style={{ width: `${columnWidths.tenNhaXeNgoai}px` }} />
              <col style={{ width: `${columnWidths.bienSoXeNgoai}px` }} />
              <col style={{ width: `${columnWidths.laiXeName}px` }} />
              <col style={{ width: `${columnWidths.sdtLaiXeNhanh}px` }} />
              <col style={{ width: `${columnWidths.demDetCy || DEFAULT_COLUMN_WIDTHS.demDetCy}px` }} />
              <col style={{ width: `${columnWidths.ghiChu}px` }} />
              <col style={{ width: `${columnWidths.saleName}px` }} />
            </colgroup>
            {renderTableHeader()}
            <tbody>
              {data.map((row, index) => renderRow(row, index))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}