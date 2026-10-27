"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";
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
  "chua_gan_xe": "Chưa gắn xe",
  "da_gan_xe": "Đã gắn xe",
  "dang_van_chuyen": "Đang vận chuyển",
  "cat_mooc_ha_cont": "Cắt mooc hạ cont",
  "hoan_tat": "Hoàn tất",
  "huy": "Hủy",
};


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
        placeholder="Nhập SĐT..."
        className={clsx(
          "w-full text-xs px-2 py-1 rounded border transition-colors outline-none",
          savedSuccess
            ? "border-green-500 bg-green-50 text-green-800 font-medium"
            : saving
            ? "border-blue-400 bg-blue-50 text-slate-500"
            : "border-gray-200 hover:border-gray-300 focus:border-blue-500 bg-white/70 focus:bg-white text-slate-800"
        )}
      />
      {saving && (
        <span className="absolute right-2 text-[10px] text-blue-600 animate-pulse">...</span>
      )}
      {savedSuccess && (
        <span className="absolute right-2 text-[10px] text-green-600 font-bold">✓</span>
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
    // Clean up existing drag listeners for this group if any
    const existingCleanup = cleanupFnsRef.current.get(groupName);
    if (existingCleanup) {
      existingCleanup();
      cleanupFnsRef.current.delete(groupName);
    }

    if (el) {
      scrollContainersRef.current.set(groupName, el);
      // Attach mouse drag-to-scroll to this section container
      const cleanup = attachMouseDragScroll(el, isDraggingRef, 1);
      cleanupFnsRef.current.set(groupName, cleanup);
    } else {
      scrollContainersRef.current.delete(groupName);
    }
  }, []);

  // Butter-smooth, zero-jank synchronized scrolling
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
      // Sync all table section containers
      scrollContainersRef.current.forEach((targetEl, groupName) => {
        if (groupName !== sourceGroup && targetEl) {
          targetEl.scrollLeft = left;
        }
      });
      // Sync top scrollbar if it wasn't the source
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

  // Enable smooth Shift + Mouse Wheel horizontal scrolling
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
      // Clean up all drag handlers on unmount
      cleanupFnsRef.current.forEach((fn) => fn());
      cleanupFnsRef.current.clear();
    };
  }, []);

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
      left: Math.max(10, rect.right - 176), // 176px is w-44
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

  const renderTableHeader = () => (
    <thead className="bg-slate-100 text-slate-800 uppercase font-bold border-b border-gray-200 text-xs sticky top-0 z-30 shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
      <tr>
        {/* --- KHOÁ CỨNG BÊN TRÁI: 100% NỀN ĐẶC (SOLID bg-slate-100) VÀ Z-INDEX 30 --- */}
        <th className="sticky left-0 bg-slate-100 z-30 w-[55px] min-w-[55px] max-w-[55px] px-2 py-2.5 text-center border-r border-gray-200 select-none">
          STT
        </th>
        <th className="sticky left-[55px] bg-slate-100 z-30 w-[105px] min-w-[105px] max-w-[105px] px-2.5 py-2.5 text-center border-r border-gray-200 select-none">
          Ngày KH
        </th>
        <th className="sticky left-[160px] bg-slate-100 z-30 w-[85px] min-w-[85px] max-w-[85px] px-2 py-2.5 text-center border-r border-gray-200 select-none">
          Giờ KH
        </th>
        <th className="sticky left-[245px] bg-slate-100 z-30 w-[170px] min-w-[170px] max-w-[170px] px-3 py-2.5 border-r-2 border-slate-300 shadow-[4px_0_8px_rgba(0,0,0,0.12)] select-none">
          Tên Khách Hàng
        </th>

        {/* --- CÁC CỘT CUỘN THEO HÌNH 2: z-10 TRONG THEAD --- */}
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[150px] min-w-[150px]">SĐT Lái Xe</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[90px] min-w-[90px] text-center">Số Công</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[100px] min-w-[100px] text-center">Phân Loại</th>
        <th className="relative z-10 bg-slate-100 px-2.5 py-2.5 border-r border-gray-200 whitespace-nowrap w-[90px] min-w-[90px] text-center">Loại Cont</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px]">Tờ Khai</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px]">BKK/Bill</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px]">Số Cont/Chì</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[120px] min-w-[120px]">Hãng Tàu</th>
        <th className="relative z-10 bg-slate-100 px-2.5 py-2.5 border-r border-gray-200 whitespace-nowrap w-[100px] min-w-[100px]">Đại Lý</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px]">Cảng Nâng</th>
        <th className="relative z-10 bg-slate-100 px-3.5 py-2.5 border-r border-gray-200 whitespace-nowrap w-[220px] min-w-[220px]">Địa Chỉ Trả Hàng</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px]">Cảng Hạ</th>
        <th className="relative z-10 bg-slate-100 px-2.5 py-2.5 border-r border-gray-200 whitespace-nowrap w-[100px] min-w-[100px]">Sub</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[120px] min-w-[120px]">BKS/Loại Xe</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px]">Tên Lái Xe</th>
        <th className="relative z-10 bg-slate-100 px-2.5 py-2.5 border-r border-gray-200 whitespace-nowrap w-[100px] min-w-[100px]">Sale</th>
        <th className="relative z-10 bg-slate-100 px-3 py-2.5 border-r border-gray-200 whitespace-nowrap w-[180px] min-w-[180px]">Ghi Chú</th>

        {/* --- KHOÁ CỨNG BÊN PHẢI: 100% NỀN ĐẶC VÀ Z-INDEX 30 --- */}
        <th className="sticky right-0 bg-slate-100 z-30 w-[85px] min-w-[85px] max-w-[85px] px-2 py-2.5 text-center border-l-2 border-slate-300 shadow-[-4px_0_8px_rgba(0,0,0,0.12)] select-none">
          Thao Tác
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
        {/* --- KHOÁ CỨNG TRÁI: Z-INDEX 20 VÀ NỀN ĐẶC TUYỆT ĐỐI --- */}
        {/* 1. STT */}
        <td className={clsx(
          isCompact ? "px-2 py-1.5" : "px-3 py-2",
          "sticky left-0 z-20 w-[55px] min-w-[55px] max-w-[55px] text-center font-semibold text-slate-600 border-r border-gray-200 select-none",
          solidStickyBg
        )}>
          {index + 1}
        </td>

        {/* 2. Ngày kế hoạch */}
        <td className={clsx(
          isCompact ? "px-2.5 py-1.5" : "px-3 py-2",
          "sticky left-[55px] z-20 w-[105px] min-w-[105px] max-w-[105px] text-slate-700 border-r border-gray-200 select-none whitespace-nowrap text-center",
          solidStickyBg
        )}>
          {row.ngayKeoVe ? format(new Date(row.ngayKeoVe), "dd/MM/yyyy") : "-"}
        </td>

        {/* 3. Giờ kế hoạch */}
        <td className={clsx(
          isCompact ? "px-2 py-1.5" : "px-2.5 py-2",
          "sticky left-[160px] z-20 w-[85px] min-w-[85px] max-w-[85px] font-medium text-slate-700 border-r border-gray-200 select-none whitespace-nowrap text-center",
          solidStickyBg
        )}>
          {row.gioHenLay || "-"}
        </td>

        {/* 4. Khách hàng */}
        <td className={clsx(
          isCompact ? "px-2.5 py-1.5" : "px-3 py-2",
          "sticky left-[245px] z-20 w-[170px] min-w-[170px] max-w-[170px] font-semibold text-slate-800 border-r-2 border-slate-300 shadow-[4px_0_8px_rgba(0,0,0,0.12)] whitespace-nowrap overflow-hidden text-ellipsis",
          solidStickyBg
        )} title={row.tenKhachHang || ""}>
          {row.tenKhachHang || "-"}
        </td>

        {/* --- CÁC CỘT CUỘN NGANG: Z-INDEX 0 --- */}
        <td className={clsx(isCompact ? "px-2 py-1" : "px-2.5 py-1.5", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[150px] min-w-[150px]")}>
          <InlinePhoneCell
            rowId={row.id}
            initialPhone={row.sdtLaiXeNhanh}
            onSaved={(newVal) => {
              row.sdtLaiXeNhanh = newVal;
            }}
          />
        </td>

        <td className={clsx(isCompact ? "px-2 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[90px] min-w-[90px] text-center font-medium text-slate-700")}>
          {row.soCong != null && row.soCong !== "" ? row.soCong : "-"}
        </td>

        <td className={clsx(isCompact ? "px-2 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[100px] min-w-[100px] text-center")}>
          {row.loaiHangHoa === "le" ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              Lẻ
            </span>
          ) : row.loaiHangHoa === "khac" ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
              Khác
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-gray-50 text-gray-500 border border-gray-200">
              {row.loaiHangHoa || "-"}
            </span>
          )}
        </td>

        <td className={clsx(isCompact ? "px-2 py-1.5" : "px-2.5 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[90px] min-w-[90px] text-center font-medium text-slate-700")}>
          {row.loaiCont || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px] font-mono text-xs text-slate-600")}>
          {row.soToKhai || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px] font-mono text-xs text-slate-600")}>
          {row.soBookBill || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px] font-mono text-xs text-slate-600")}>
          {row.soChi || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[120px] min-w-[120px] text-slate-700")}>
          {row.hangTau?.tenHangTau || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-2.5 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[100px] min-w-[100px] text-slate-700")}>
          {row.daiLy || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px] text-slate-700")}>
          {row.cangNang?.tenCang || row.cangNangText || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-3.5 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[220px] min-w-[220px] max-w-[220px] overflow-hidden text-ellipsis text-slate-700")} title={row.diemDongTraHang || ""}>
          {row.diemDongTraHang || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px] text-slate-700")}>
          {row.cangHa?.tenCang || row.cangHaText || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-2.5 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[100px] min-w-[100px] text-slate-700")}>
          {row.tenNhaXeNgoai || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[120px] min-w-[120px] font-medium text-slate-800")}>
          {row.bienSoXeNgoai || (row.loaiXeYeuCau === "xe_dau_keo" ? "Đầu kéo" : row.loaiXeYeuCau === "xe_tai" ? "Xe tải" : "-")}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[130px] min-w-[130px] text-slate-700")}>
          {row.laiXeName || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-2.5 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[100px] min-w-[100px] text-slate-600")}>
          {row.saleName || "-"}
        </td>

        <td className={clsx(isCompact ? "px-2.5 py-1.5" : "px-3 py-2", "relative z-0 border-r border-gray-200 whitespace-nowrap w-[180px] min-w-[180px] max-w-[180px] overflow-hidden text-ellipsis text-slate-600")} title={row.ghiChu || ""}>
          {row.ghiChu || "-"}
        </td>

        {/* --- KHOÁ CỨNG PHẢI: Z-INDEX 20 VÀ NỀN ĐẶC TUYỆT ĐỐI --- */}
        <td className={clsx(
          isCompact ? "px-2 py-1.5" : "px-2.5 py-2",
          "sticky right-0 z-20 w-[85px] min-w-[85px] max-w-[85px] text-center border-l-2 border-slate-300 shadow-[-4px_0_8px_rgba(0,0,0,0.12)]",
          solidStickyBg
        )}>
          <div className="flex justify-center items-center">
            <button
              onClick={(e) => handleOpenDropdown(e, row)}
              className="p-1.5 hover:bg-slate-200 rounded-md transition-colors text-slate-600 hover:text-slate-900 cursor-pointer"
              title="Thao tác"
            >
              <MoreHorizontal className="w-4 h-4" />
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
    <div className="space-y-4">
      {/* THANH CUỘN NGANG TRÊN (TOP SCROLLBAR) */}
      <div 
        ref={topScrollRef}
        onScroll={() => handleSyncScroll("__top__")}
        className="w-full overflow-x-auto overflow-y-hidden custom-scrollbar h-3 bg-slate-100 border border-gray-200 rounded-md cursor-pointer select-none"
      >
        <div style={{ width: "2410px", height: "1px" }} />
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
              className="bg-slate-100 px-4 py-2 border-b border-gray-200 flex items-center justify-between cursor-pointer hover:bg-slate-200 transition-colors select-none"
            >
              <div className="flex items-center gap-2">
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 text-slate-600" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-600" />
                )}
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  {groupName}
                </h2>
                <span className="bg-blue-600 text-white text-xs font-semibold px-2 py-0.5 rounded-full">
                  {groupItems.length}
                </span>
              </div>
              <span className="text-xs text-slate-500 italic">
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
                <table className={clsx("w-full text-left table-auto border-collapse min-w-[2410px]", isCompact ? "text-xs" : "text-sm")}>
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

      {/* PORTAL DROPDOWN CHO THAO TÁC - TUYỆT ĐỐI KHÔNG BỊ TRÀN HAY BỊ CẮT BỞI OVERFLOW / THEAD */}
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
            className="w-44 bg-white rounded-lg shadow-2xl z-[9999] border border-gray-200 py-1.5 text-xs text-left animate-in fade-in zoom-in-95 duration-100 select-none"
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
              <Eye className="w-3.5 h-3.5 mr-2 text-indigo-600" /> Xem chi tiết
            </button>
            
            <button
              onClick={() => {
                onPrint ? onPrint(activeDropdown.row.id) : handlePrint(activeDropdown.row.id);
                setActiveDropdown(null);
              }}
              className="flex items-center w-full px-3 py-2 text-emerald-700 hover:bg-slate-100 font-medium transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 mr-2 text-emerald-600" /> In lệnh
            </button>

            <div className="border-t border-gray-100 my-1"></div>

            <button
              onClick={() => {
                const id = activeDropdown.row.id;
                setActiveDropdown(null);
                onDelete ? onDelete(id) : handleDelete(id);
              }}
              className="flex items-center w-full px-3 py-2 text-red-600 hover:bg-red-50 font-medium transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 mr-2 text-red-600" /> Xóa lô hàng
            </button>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}
