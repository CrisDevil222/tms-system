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
  daiLy?: string | null;
  hangTau?: { id: number; tenHangTau: string } | null;
  cangNang?: { id: number; tenCang: string } | null;
  cangNangText?: string | null;
  diemDongTraHang?: string | null;
  cangHa?: { id: number; tenCang: string } | null;
  cangHaText?: string | null;
  laiXeName?: string | null;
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

// ĐỘ RỘNG MẶC ĐỊNH MỚI TINH CHỈNH GỌN GÀNG, SÁT NỘI DUNG
const DEFAULT_COLUMN_WIDTHS: Record<string, number> = {
  stt: 38,             // Sát khít 1-2 chữ số
  ngayKeoVe: 74,       // Sát khít dd/MM/yyyy
  gioHenLay: 58,       // Sát khít giờ (VD: 8h, 13h30)
  tenKhachHang: 150,   // Tên KH
  soCong: 65,          // Số công gọn gàng
  loaiHangHoa: 70,     // Phân loại gọn gàng
  loaiCont: 68,        // Loại cont (20DC, 40HC...)
  soToKhai: 68,        // Giảm 50% so với trước (130 -> 68)
  soBookBill: 68,      // Bằng đúng Số Tờ khai sau giảm (68)
  soChi: 156,          // Tăng 20% so với trước (130 -> 156)
  hangTau: 85,         // Thu nhỏ vừa khít nội dung
  daiLy: 75,           // Thu nhỏ vừa khít nội dung
  cangNang: 95,        // Thu nhỏ vừa khít nội dung
  diemDongTraHang: 240,// Giữ rộng cho "Địa chỉ giao nhận hàng"
  cangHa: 95,          // Thu nhỏ vừa khít nội dung
  tenNhaXeNgoai: 75,   // Sub - thu nhỏ vừa khít
  bienSoXeNgoai: 85,   // BKS/Loại xe - thu nhỏ vừa khít
  laiXeName: 105,      // Tên lái xe - thu nhỏ vừa khít
  saleName: 75,        // Sale - thu nhỏ vừa khít
  ghiChu: 130,         // Ghi chú - thu nhỏ vừa khít
  sdtLaiXeNhanh: 105,  // SĐT Lái xe - sát nội dung
  actions: 65,         // Thao tác
};

const STORAGE_KEY_COL_WIDTHS = "tms_lo_hang_column_widths_v2";

function InlinePhoneCell({
  rowId,
  initialPhone,
  onSaved,
}: {
  rowId: number;
  initialPhone?: string | null;
  onSaved?: (newVal: string) => void;
}) {
  const [val, setVal] = useState(initialPhone || "");
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    setVal(initialPhone || "");
  }, [initialPhone]);

  const handleSave = async (newVal: string) => {
    const trimmed = newVal.trim();
    if (trimmed === (initialPhone || "")) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/lo-hang/${rowId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sdtLaiXeNhanh: trimmed || null }),
      });
      if (res.ok) {
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2000);
        if (onSaved) onSaved(trimmed);
      } else {
        alert("Lỗi khi lưu SĐT lái xe");
      }
    } catch (e) {
      alert("Lỗi kết nối khi lưu SĐT");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="relative flex items-center w-full"
      onClick={(e) => e.stopPropagation()}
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
        onBlur={() => handleSave(val)}
        placeholder="SĐT..."
        className={clsx(
          "w-full px-1.5 py-0.5 rounded border transition-colors outline-none text-center",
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
  onEdit: (row: any) => void;
  onView: (id: number) => void;
  onRefresh: () => void;
  onRowClick?: (row: any) => void;
  selectedRowId?: number;
  isCompact?: boolean;
  onDelete?: (id: number) => void;
  onPrint?: (id: number) => void;
}
export default function LoHangTable({ 
  data = [], 
  groupedData,
  loading, 
  onEdit, 
  onView, 
  onRefresh, 
  onRowClick, 
  selectedRowId, 
  isCompact, 
  onDelete, 
  onPrint 
}: LoHangTableProps) {
  const [activeDropdown, setActiveDropdown] = useState<{
    row: LoHangType;
    top: number;
    left: number;
    openUpward: boolean;
  } | null>(null);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  
  // Column Widths with LocalStorage persistence
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(DEFAULT_COLUMN_WIDTHS);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_COL_WIDTHS);
      if (saved) {
        const parsed = JSON.parse(saved);
        setColumnWidths(prev => ({ ...prev, ...parsed }));
      }
    } catch (e) {}
  }, []);

  const handleSaveWidths = (newWidths: Record<string, number>) => {
    try {
      localStorage.setItem(STORAGE_KEY_COL_WIDTHS, JSON.stringify(newWidths));
    } catch (e) {}
  };

  // Dragging state to prevent accidental row clicks after drag-scroll
  const isDraggingRef = useRef(false);

  // References for synchronized horizontal scrolling across sections
  const scrollContainersRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const cleanupFnsRef = useRef<Map<string, () => void>>(new Map());
  const topScrollRef = useRef<HTMLDivElement>(null);
  const activeSourceRef = useRef<string | null>(null);
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const rafIdRef = useRef<number | null>(null);

  const registerContainer = useCallback((groupName: string, el: HTMLDivElement | null) => {
    const existingCleanup = cleanupFnsRef.current.get(groupName);
    if (existingCleanup) {
      existingCleanup();
      cleanupFnsRef.current.delete(groupName);
    }

    if (el) {
      scrollContainersRef.current.set(groupName, el);
      const cleanup = attachMouseDragScroll(el, isDraggingRef, 1);
      cleanupFnsRef.current.set(groupName, cleanup);
    } else {
      scrollContainersRef.current.delete(groupName);
    }
  }, []);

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
      if (res.ok) onRefresh();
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

  // Dynamic sticky offsets
  const leftStt = 0;
  const leftNgay = columnWidths.stt;
  const leftGio = columnWidths.stt + columnWidths.ngayKeoVe;
  const leftTen = columnWidths.stt + columnWidths.ngayKeoVe + columnWidths.gioHenLay;

  const totalTableWidth = useMemo(() => {
    return Object.values(columnWidths).reduce((a, b) => a + b, 0);
  }, [columnWidths]);

  const renderResizeHandle = (colKey: string) => (
    <div
      className="absolute right-0 top-0 bottom-0 w-2 cursor-col-resize select-none touch-none group hover:bg-blue-500/70 active:bg-blue-600 transition-colors z-40"
      onMouseDown={(e) => startResize(colKey, e)}
      onDoubleClick={(e) => {
        e.stopPropagation();
        const def = DEFAULT_COLUMN_WIDTHS[colKey];
        setColumnWidths(prev => {
          const updated = { ...prev, [colKey]: def };
          handleSaveWidths(updated);
          return updated;
        });
      }}
      title="Kéo để chỉnh độ rộng (nhấp đúp để đặt lại mặc định)"
    >
      <div className="w-[1px] h-full bg-slate-300 mx-auto group-hover:bg-blue-600" />
    </div>
  );

  const renderTableHeader = () => (
    <thead className="bg-slate-100 text-slate-800 uppercase font-bold border-b border-gray-200 sticky top-0 z-30 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
      <tr>
        {/* --- KHÓA CỨNG BÊN TRÁI: KHÔNG GIÃN THỪA, VỪA KHÍT NỘI DUNG --- */}
        {/* 1. STT */}
        <th 
          style={{ 
            left: `${leftStt}px`, 
            width: `${columnWidths.stt}px`, 
            minWidth: `${columnWidths.stt}px`, 
            maxWidth: `${columnWidths.stt}px` 
          }}
          className="sticky bg-slate-100 z-30 px-1 py-2 text-center border-r border-gray-200 select-none relative group/th overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">STT</div>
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
          className="sticky bg-slate-100 z-30 px-1.5 py-2 text-center border-r border-gray-200 select-none relative group/th overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Ngày KH</div>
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
          className="sticky bg-slate-100 z-30 px-1.5 py-2 text-center border-r border-gray-200 select-none relative group/th overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Giờ KH</div>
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
          className="sticky bg-slate-100 z-30 px-2.5 py-2 border-r-2 border-slate-300 shadow-[4px_0_8px_rgba(0,0,0,0.12)] select-none relative group/th overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Tên KH</div>
          {renderResizeHandle("tenKhachHang")}
        </th>

        {/* --- CÁC CỘT CUỘN: ĐỘ RỘNG SÁT NỘI DUNG --- */}
        {/* 5. Số Công */}
        <th 
          style={{ 
            width: `${columnWidths.soCong}px`, 
            minWidth: `${columnWidths.soCong}px`, 
            maxWidth: `${columnWidths.soCong}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 text-center group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Số Công</div>
          {renderResizeHandle("soCong")}
        </th>

        {/* 6. Phân Loại */}
        <th 
          style={{ 
            width: `${columnWidths.loaiHangHoa}px`, 
            minWidth: `${columnWidths.loaiHangHoa}px`, 
            maxWidth: `${columnWidths.loaiHangHoa}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 text-center group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Phân Loại</div>
          {renderResizeHandle("loaiHangHoa")}
        </th>

        {/* 7. Loại Cont */}
        <th 
          style={{ 
            width: `${columnWidths.loaiCont}px`, 
            minWidth: `${columnWidths.loaiCont}px`, 
            maxWidth: `${columnWidths.loaiCont}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 text-center group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Loại Cont</div>
          {renderResizeHandle("loaiCont")}
        </th>

        {/* 8. Tờ Khai (giảm 50% độ rộng) */}
        <th 
          style={{ 
            width: `${columnWidths.soToKhai}px`, 
            minWidth: `${columnWidths.soToKhai}px`, 
            maxWidth: `${columnWidths.soToKhai}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Tờ Khai</div>
          {renderResizeHandle("soToKhai")}
        </th>

        {/* 9. BKK/Bill (bằng với Số Tờ khai sau giảm) */}
        <th 
          style={{ 
            width: `${columnWidths.soBookBill}px`, 
            minWidth: `${columnWidths.soBookBill}px`, 
            maxWidth: `${columnWidths.soBookBill}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">BKK/Bill</div>
          {renderResizeHandle("soBookBill")}
        </th>

        {/* 10. Số Cont/Chì (tăng thêm 20%) */}
        <th 
          style={{ 
            width: `${columnWidths.soChi}px`, 
            minWidth: `${columnWidths.soChi}px`, 
            maxWidth: `${columnWidths.soChi}px` 
          }} 
          className="relative z-10 bg-slate-100 px-2 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Số Cont/Chì</div>
          {renderResizeHandle("soChi")}
        </th>

        {/* 11. Hãng Tàu */}
        <th 
          style={{ 
            width: `${columnWidths.hangTau}px`, 
            minWidth: `${columnWidths.hangTau}px`, 
            maxWidth: `${columnWidths.hangTau}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Hãng Tàu</div>
          {renderResizeHandle("hangTau")}
        </th>

        {/* 12. Đại Lý */}
        <th 
          style={{ 
            width: `${columnWidths.daiLy}px`, 
            minWidth: `${columnWidths.daiLy}px`, 
            maxWidth: `${columnWidths.daiLy}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Đại Lý</div>
          {renderResizeHandle("daiLy")}
        </th>

        {/* 13. Cảng Nâng */}
        <th 
          style={{ 
            width: `${columnWidths.cangNang}px`, 
            minWidth: `${columnWidths.cangNang}px`, 
            maxWidth: `${columnWidths.cangNang}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Cảng Nâng</div>
          {renderResizeHandle("cangNang")}
        </th>

        {/* 14. Địa Chỉ Giao Nhận Hàng (đổi tên theo mục 3) */}
        <th 
          style={{ 
            width: `${columnWidths.diemDongTraHang}px`, 
            minWidth: `${columnWidths.diemDongTraHang}px`, 
            maxWidth: `${columnWidths.diemDongTraHang}px` 
          }} 
          className="relative z-10 bg-slate-100 px-2.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Địa Chỉ Giao Nhận Hàng</div>
          {renderResizeHandle("diemDongTraHang")}
        </th>

        {/* 15. Cảng Hạ */}
        <th 
          style={{ 
            width: `${columnWidths.cangHa}px`, 
            minWidth: `${columnWidths.cangHa}px`, 
            maxWidth: `${columnWidths.cangHa}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Cảng Hạ</div>
          {renderResizeHandle("cangHa")}
        </th>

        {/* 16. Sub */}
        <th 
          style={{ 
            width: `${columnWidths.tenNhaXeNgoai}px`, 
            minWidth: `${columnWidths.tenNhaXeNgoai}px`, 
            maxWidth: `${columnWidths.tenNhaXeNgoai}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Sub</div>
          {renderResizeHandle("tenNhaXeNgoai")}
        </th>

        {/* 17. BKS/Loại Xe */}
        <th 
          style={{ 
            width: `${columnWidths.bienSoXeNgoai}px`, 
            minWidth: `${columnWidths.bienSoXeNgoai}px`, 
            maxWidth: `${columnWidths.bienSoXeNgoai}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">BKS/Loại Xe</div>
          {renderResizeHandle("bienSoXeNgoai")}
        </th>

        {/* 18. Tên Lái Xe */}
        <th 
          style={{ 
            width: `${columnWidths.laiXeName}px`, 
            minWidth: `${columnWidths.laiXeName}px`, 
            maxWidth: `${columnWidths.laiXeName}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Tên Lái Xe</div>
          {renderResizeHandle("laiXeName")}
        </th>

        {/* 19. Sale */}
        <th 
          style={{ 
            width: `${columnWidths.saleName}px`, 
            minWidth: `${columnWidths.saleName}px`, 
            maxWidth: `${columnWidths.saleName}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Sale</div>
          {renderResizeHandle("saleName")}
        </th>

        {/* 20. Ghi Chú */}
        <th 
          style={{ 
            width: `${columnWidths.ghiChu}px`, 
            minWidth: `${columnWidths.ghiChu}px`, 
            maxWidth: `${columnWidths.ghiChu}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Ghi Chú</div>
          {renderResizeHandle("ghiChu")}
        </th>

        {/* 21. SĐT Lái Xe */}
        <th 
          style={{ 
            width: `${columnWidths.sdtLaiXeNhanh}px`, 
            minWidth: `${columnWidths.sdtLaiXeNhanh}px`, 
            maxWidth: `${columnWidths.sdtLaiXeNhanh}px` 
          }} 
          className="relative z-10 bg-slate-100 px-1.5 py-2 border-r border-gray-200 group/th select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">SĐT Lái Xe</div>
          {renderResizeHandle("sdtLaiXeNhanh")}
        </th>

        {/* 22. Thao Tác */}
        <th 
          style={{ 
            width: `${columnWidths.actions}px`, 
            minWidth: `${columnWidths.actions}px`, 
            maxWidth: `${columnWidths.actions}px` 
          }}
          className="sticky right-0 bg-slate-100 z-30 px-1.5 py-2 text-center border-l-2 border-slate-300 shadow-[-4px_0_8px_rgba(0,0,0,0.12)] select-none overflow-hidden"
        >
          <div className="overflow-hidden text-ellipsis whitespace-nowrap">Thao Tác</div>
        </th>
      </tr>
    </thead>
  );
  const renderRow = (row: LoHangType, index: number) => {
    const isSelected = row.id === selectedRowId;

    const solidStickyBg = isSelected 
      ? "bg-blue-100" 
      : (index % 2 === 0 ? "bg-white group-hover:bg-slate-100" : "bg-slate-50 group-hover:bg-slate-100");

    const rowBg = isSelected 
      ? "bg-blue-100" 
      : (index % 2 === 0 ? "bg-white hover:bg-slate-100" : "bg-slate-50 hover:bg-slate-100");

    return (
      <tr 
        key={row.id} data-malo={row.maLo} 
        className={clsx(
          "cursor-pointer group border-b border-gray-200 last:border-b-0", 
          rowBg
        )} 
        onClick={() => {
          if (isDraggingRef.current) return;
          if (onRowClick) onRowClick(row);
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
            "sticky z-20 px-1 py-1 text-center font-semibold text-slate-600 border-r border-gray-200 select-none overflow-hidden",
            solidStickyBg
          )}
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
            "sticky z-20 px-1 py-1 text-slate-700 border-r border-gray-200 select-none whitespace-nowrap text-center overflow-hidden",
            solidStickyBg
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
            "sticky z-20 px-1 py-1 font-medium text-slate-700 border-r border-gray-200 select-none whitespace-nowrap text-center overflow-hidden",
            solidStickyBg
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
            "sticky z-20 px-2 py-1 font-semibold text-slate-800 border-r-2 border-slate-300 shadow-[4px_0_8px_rgba(0,0,0,0.12)] whitespace-nowrap overflow-hidden text-ellipsis",
            solidStickyBg
          )} 
          title={row.tenKhachHang || ""}
        >
          {row.tenKhachHang || "-"}
        </td>

        {/* 5. Số công */}
        <td 
          style={{ 
            width: `${columnWidths.soCong}px`, 
            minWidth: `${columnWidths.soCong}px`, 
            maxWidth: `${columnWidths.soCong}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-center font-medium text-slate-700 overflow-hidden text-ellipsis"
        >
          {row.soCong != null && row.soCong !== "" ? row.soCong : "-"}
        </td>

        {/* 6. Phân loại */}
        <td 
          style={{ 
            width: `${columnWidths.loaiHangHoa}px`, 
            minWidth: `${columnWidths.loaiHangHoa}px`, 
            maxWidth: `${columnWidths.loaiHangHoa}px` 
          }}
          className="relative z-0 px-1 py-1 border-r border-gray-200 whitespace-nowrap text-center overflow-hidden"
        >
          {row.loaiHangHoa === "le" ? (
            <span className="inline-flex items-center px-1 py-0.5 rounded font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              Lẻ
            </span>
          ) : row.loaiHangHoa === "khac" ? (
            <span className="inline-flex items-center px-1 py-0.5 rounded font-semibold bg-slate-100 text-slate-600 border border-slate-200">
              Khác
            </span>
          ) : (
            <span className="inline-flex items-center px-1 py-0.5 rounded font-medium bg-gray-50 text-gray-500 border border-gray-200">
              {row.loaiHangHoa || "-"}
            </span>
          )}
        </td>

        {/* 7. Loại Cont */}
        <td 
          style={{ 
            width: `${columnWidths.loaiCont}px`, 
            minWidth: `${columnWidths.loaiCont}px`, 
            maxWidth: `${columnWidths.loaiCont}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-center font-medium text-slate-700 overflow-hidden text-ellipsis"
        >
          {row.loaiCont || "-"}
        </td>

        {/* 8. Tờ khai */}
        <td 
          style={{ 
            width: `${columnWidths.soToKhai}px`, 
            minWidth: `${columnWidths.soToKhai}px`, 
            maxWidth: `${columnWidths.soToKhai}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis"
          title={row.soToKhai || ""}
        >
          {row.soToKhai || "-"}
        </td>

        {/* 9. BKK/Bill */}
        <td 
          style={{ 
            width: `${columnWidths.soBookBill}px`, 
            minWidth: `${columnWidths.soBookBill}px`, 
            maxWidth: `${columnWidths.soBookBill}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis"
          title={row.soBookBill || ""}
        >
          {row.soBookBill || "-"}
        </td>

        {/* 10. Số Cont/Chì */}
        <td 
          style={{ 
            width: `${columnWidths.soChi}px`, 
            minWidth: `${columnWidths.soChi}px`, 
            maxWidth: `${columnWidths.soChi}px` 
          }}
          className="relative z-0 px-2 py-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis"
          title={row.soChi || ""}
        >
          {row.soChi || "-"}
        </td>

        {/* 11. Hãng tàu */}
        <td 
          style={{ 
            width: `${columnWidths.hangTau}px`, 
            minWidth: `${columnWidths.hangTau}px`, 
            maxWidth: `${columnWidths.hangTau}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis"
          title={row.hangTau?.tenHangTau || ""}
        >
          {row.hangTau?.tenHangTau || "-"}
        </td>

        {/* 12. Đại lý */}
        <td 
          style={{ 
            width: `${columnWidths.daiLy}px`, 
            minWidth: `${columnWidths.daiLy}px`, 
            maxWidth: `${columnWidths.daiLy}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis"
          title={row.daiLy || ""}
        >
          {row.daiLy || "-"}
        </td>

        {/* 13. Cảng nâng */}
        <td 
          style={{ 
            width: `${columnWidths.cangNang}px`, 
            minWidth: `${columnWidths.cangNang}px`, 
            maxWidth: `${columnWidths.cangNang}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis"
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
          className="relative z-0 px-2 py-1 border-r border-gray-200 whitespace-nowrap overflow-hidden text-ellipsis text-slate-700" 
          title={row.diemDongTraHang || ""}
        >
          {row.diemDongTraHang || "-"}
        </td>

        {/* 15. Cảng hạ */}
        <td 
          style={{ 
            width: `${columnWidths.cangHa}px`, 
            minWidth: `${columnWidths.cangHa}px`, 
            maxWidth: `${columnWidths.cangHa}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis"
          title={row.cangHa?.tenCang || row.cangHaText || ""}
        >
          {row.cangHa?.tenCang || row.cangHaText || "-"}
        </td>

        {/* 16. Sub */}
        <td 
          style={{ 
            width: `${columnWidths.tenNhaXeNgoai}px`, 
            minWidth: `${columnWidths.tenNhaXeNgoai}px`, 
            maxWidth: `${columnWidths.tenNhaXeNgoai}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis"
          title={row.tenNhaXeNgoai || ""}
        >
          {row.tenNhaXeNgoai || "-"}
        </td>

        {/* 17. Biển số xe */}
        <td 
          style={{ 
            width: `${columnWidths.bienSoXeNgoai}px`, 
            minWidth: `${columnWidths.bienSoXeNgoai}px`, 
            maxWidth: `${columnWidths.bienSoXeNgoai}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap font-medium text-slate-800 overflow-hidden text-ellipsis"
          title={row.bienSoXeNgoai || ""}
        >
          {row.bienSoXeNgoai || (row.loaiXeYeuCau === "xe_dau_keo" ? "Đầu kéo" : row.loaiXeYeuCau === "xe_tai" ? "Xe tải" : "-")}
        </td>

        {/* 18. Lái xe */}
        <td 
          style={{ 
            width: `${columnWidths.laiXeName}px`, 
            minWidth: `${columnWidths.laiXeName}px`, 
            maxWidth: `${columnWidths.laiXeName}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-slate-700 overflow-hidden text-ellipsis"
          title={row.laiXeName || ""}
        >
          {row.laiXeName || "-"}
        </td>

        {/* 19. Sale */}
        <td 
          style={{ 
            width: `${columnWidths.saleName}px`, 
            minWidth: `${columnWidths.saleName}px`, 
            maxWidth: `${columnWidths.saleName}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap text-slate-600 overflow-hidden text-ellipsis"
          title={row.saleName || ""}
        >
          {row.saleName || "-"}
        </td>

        {/* 20. Ghi chú */}
        <td 
          style={{ 
            width: `${columnWidths.ghiChu}px`, 
            minWidth: `${columnWidths.ghiChu}px`, 
            maxWidth: `${columnWidths.ghiChu}px` 
          }}
          className="relative z-0 px-1.5 py-1 border-r border-gray-200 whitespace-nowrap overflow-hidden text-ellipsis text-slate-600" 
          title={row.ghiChu || ""}
        >
          {row.ghiChu || "-"}
        </td>

        {/* 21. SĐT Lái Xe */}
        <td 
          style={{ 
            width: `${columnWidths.sdtLaiXeNhanh}px`, 
            minWidth: `${columnWidths.sdtLaiXeNhanh}px`, 
            maxWidth: `${columnWidths.sdtLaiXeNhanh}px` 
          }}
          className="relative z-0 px-1 py-0.5 border-r border-gray-200 whitespace-nowrap overflow-hidden"
        >
          <InlinePhoneCell
            rowId={row.id}
            initialPhone={row.sdtLaiXeNhanh}
            onSaved={(newVal) => {
              row.sdtLaiXeNhanh = newVal;
            }}
          />
        </td>

        {/* 22. Thao Tác */}
        <td 
          style={{ 
            width: `${columnWidths.actions}px`, 
            minWidth: `${columnWidths.actions}px`, 
            maxWidth: `${columnWidths.actions}px` 
          }}
          className={clsx(
            "sticky right-0 z-20 px-1 py-1 text-center border-l-2 border-slate-300 shadow-[-4px_0_8px_rgba(0,0,0,0.12)] overflow-hidden",
            solidStickyBg
          )}
        >
          <div className="flex justify-center items-center">
            <button
              onClick={(e) => handleOpenDropdown(e, row)}
              className="p-1 hover:bg-slate-200 rounded transition-colors text-slate-600 hover:text-slate-900 cursor-pointer"
              title="Thao tác"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </td>
      </tr>
    );
  };

  const sections: [string, LoHangType[]][] = groupedData 
    ? (Object.entries(groupedData).filter(([_, items]) => items && items.length > 0) as [string, LoHangType[]][])
    : [["Danh sách lô hàng", data]];

  const totalRowsCount = sections.reduce((acc, [_, items]) => acc + items.length, 0);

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
    <div className="space-y-4 lo-hang-excel-table-container">
      {/* SCOPED FONT CHO TOÀN BỘ BẢNG DỮ LIỆU: TIMES NEW ROMAN 11PX */}
      <style dangerouslySetInnerHTML={{ __html: `
        .lo-hang-excel-table-container table,
        .lo-hang-excel-table-container th,
        .lo-hang-excel-table-container td,
        .lo-hang-excel-table-container td span,
        .lo-hang-excel-table-container th span,
        .lo-hang-excel-table-container input {
          font-family: "Times New Roman", Times, serif !important;
          font-size: 11px !important;
        }
        .lo-hang-excel-table-container th {
          font-weight: 700 !important;
        }
      `}} />

      {/* THANH CUỘN NGANG TRÊN (TOP SCROLLBAR) */}
      <div 
        ref={topScrollRef}
        onScroll={() => handleSyncScroll("__top__")}
        className="w-full overflow-x-auto overflow-y-hidden custom-scrollbar h-2.5 bg-slate-100 border border-gray-200 rounded-md cursor-pointer select-none"
      >
        <div style={{ width: `${totalTableWidth}px`, height: "1px" }} />
      </div>

      {sections.map(([groupName, groupItems]) => {
        const isCollapsed = collapsedGroups[groupName];
        const maxHeightClass = groupItems.length > 8 ? "max-h-[350px]" : "";

        return (
          <div 
            key={groupName} 
            className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden"
          >
            {/* TIÊU ĐỀ PHÂN ĐOẠN */}
            <div 
              onClick={() => toggleGroup(groupName)}
              className="bg-slate-100 px-3 py-1.5 border-b border-gray-200 flex items-center justify-between cursor-pointer hover:bg-slate-200 transition-colors select-none"
            >
              <div className="flex items-center gap-2">
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 text-slate-600" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-600" />
                )}
                <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  {groupName}
                </h2>
                <span className="bg-blue-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                  {groupItems.length}
                </span>
              </div>
              <span className="text-[11px] text-slate-500 italic">
                {isCollapsed ? "(Đang thu gọn - nhấp để mở)" : `Hiển thị ${groupItems.length} lô`}
              </span>
            </div>

            {/* BẢNG DỮ LIỆU CỦA PHÂN ĐOẠN */}
            {!isCollapsed && (
              <div
                ref={(el) => registerContainer(groupName, el)}
                onScroll={() => handleSyncScroll(groupName)}
                className={clsx(
                  "w-full overflow-x-auto overflow-y-auto hide-x-scrollbar cursor-grab [contain:paint] [will-change:scroll-position] [transform:translateZ(0)]",
                  maxHeightClass
                )}
              >
                <table 
                  style={{ minWidth: `${totalTableWidth}px`, width: `${totalTableWidth}px` }}
                  className="text-left table-fixed border-collapse"
                >
                  <colgroup>
                    <col style={{ width: `${columnWidths.stt}px` }} />
                    <col style={{ width: `${columnWidths.ngayKeoVe}px` }} />
                    <col style={{ width: `${columnWidths.gioHenLay}px` }} />
                    <col style={{ width: `${columnWidths.tenKhachHang}px` }} />
                    <col style={{ width: `${columnWidths.soCong}px` }} />
                    <col style={{ width: `${columnWidths.loaiHangHoa}px` }} />
                    <col style={{ width: `${columnWidths.loaiCont}px` }} />
                    <col style={{ width: `${columnWidths.soToKhai}px` }} />
                    <col style={{ width: `${columnWidths.soBookBill}px` }} />
                    <col style={{ width: `${columnWidths.soChi}px` }} />
                    <col style={{ width: `${columnWidths.hangTau}px` }} />
                    <col style={{ width: `${columnWidths.daiLy}px` }} />
                    <col style={{ width: `${columnWidths.cangNang}px` }} />
                    <col style={{ width: `${columnWidths.diemDongTraHang}px` }} />
                    <col style={{ width: `${columnWidths.cangHa}px` }} />
                    <col style={{ width: `${columnWidths.tenNhaXeNgoai}px` }} />
                    <col style={{ width: `${columnWidths.bienSoXeNgoai}px` }} />
                    <col style={{ width: `${columnWidths.laiXeName}px` }} />
                    <col style={{ width: `${columnWidths.saleName}px` }} />
                    <col style={{ width: `${columnWidths.ghiChu}px` }} />
                    <col style={{ width: `${columnWidths.sdtLaiXeNhanh}px` }} />
                    <col style={{ width: `${columnWidths.actions}px` }} />
                  </colgroup>
                  {renderTableHeader()}
                  <tbody className="divide-y divide-gray-100">
                    {groupItems.map((row, index) => renderRow(row, index))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}

      {/* PORTAL DROPDOWN CHO THAO TÁC */}
      {activeDropdown && typeof document !== "undefined" && createPortal(
        <>
          <div 
            className="fixed inset-0 z-[9998] bg-transparent cursor-default"
            onClick={(e) => {
              e.stopPropagation();
              setActiveDropdown(null);
            }}
          />
          <div 
            style={{
              position: "fixed",
              top: activeDropdown.openUpward ? undefined : activeDropdown.top,
              bottom: activeDropdown.openUpward ? (window.innerHeight - activeDropdown.top) : undefined,
              left: activeDropdown.left,
            }}
            className="w-44 bg-white rounded-lg shadow-2xl z-[9999] border border-gray-200 py-1.5 text-xs text-left animate-in fade-in zoom-in-95 duration-100 select-none font-sans"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => {
                onEdit(activeDropdown.row);
                setActiveDropdown(null);
              }}
              className="flex items-center w-full px-3 py-2 text-gray-700 hover:bg-slate-100 font-medium transition-colors cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5 mr-2 text-blue-600" /> Chỉnh sửa
            </button>
            
            <button
              onClick={() => {
                onView(activeDropdown.row.id);
                setActiveDropdown(null);
              }}
              className="flex items-center w-full px-3 py-2 text-gray-700 hover:bg-slate-100 font-medium transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 mr-2 text-emerald-600" /> Xem chi tiết
            </button>
            
            <button
              onClick={() => {
                handlePrint(activeDropdown.row.id);
                setActiveDropdown(null);
              }}
              className="flex items-center w-full px-3 py-2 text-gray-700 hover:bg-slate-100 font-medium transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 mr-2 text-purple-600" /> In lệnh
            </button>
            
            <button
              onClick={() => {
                handleDelete(activeDropdown.row.id);
                setActiveDropdown(null);
              }}
              className="flex items-center w-full px-3 py-2 text-red-600 hover:bg-red-50 font-medium transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 mr-2" /> Xóa lô hàng
            </button>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}