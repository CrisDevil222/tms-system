"use client";
import { usePermissions } from "@/hooks/usePermissions";
import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Plus, Search, Filter, ChevronDown, ChevronRight, Edit, Copy, Trash2, Printer, Download, LayoutTemplate, Columns } from "lucide-react";
import LoHangTable from "./components/LoHangTable";
import LoHangFormModal from "./components/LoHangFormModal";
import LoHangDetailsModal from "./components/LoHangDetailsModal";
import PageHeader from "@/components/ui/PageHeader";
import DuplicateAlertPopup, { DuplicateAlertSummary } from "@/components/ui/DuplicateAlertPopup";
import clsx from "clsx";


function getLocalYMD(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function LoHangPage() { 
  const { can, isLoading: permLoading } = usePermissions();
  const canAdd = !permLoading && can("lo_hang", "them");
  const canEdit = !permLoading && can("lo_hang", "sua");
  const canDelete = !permLoading && can("lo_hang", "xoa");
  const canPrint = !permLoading && can("lo_hang", "inAn");
  const canExport = !permLoading && can("lo_hang", "xuatDuLieu");
  const canEditPhone = !permLoading && (can("lo_hang", "sua") || can("dieu_xe", "sua"));

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [dateLimitWindow, setDateLimitWindow] = useState<{ min: string; max: string } | null>(null);
  const [duplicateAlert, setDuplicateAlert] = useState<DuplicateAlertSummary | null>(null);
  const [showDuplicatePopup, setShowDuplicatePopup] = useState(false);
  
  // Filters
  const [search, setSearch] = useState("");
  const [ngayKeoVeTu, setNgayKeoVeTu] = useState(() => getLocalYMD(0));
  const [ngayKeoVeDen, setNgayKeoVeDen] = useState(() => getLocalYMD(1));
  const [maKhachHang, setMaKhachHang] = useState("");
  const [soToKhai, setSoToKhai] = useState("");
  const [soBookBill, setSoBookBill] = useState("");
  const [soChi, setSoChi] = useState("");
  const [saleFilter, setSaleFilter] = useState("");
  const [loaiHangFilter, setLoaiHangFilter] = useState("");
  const [khachHangs, setKhachHangs] = useState<any[]>([]);

  // Filter expand/collapse
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tms_lo_hang_filter_expanded");
      if (saved === "true") setIsFilterExpanded(true);
    } catch (e) {}
  }, []);

  const toggleFilterExpanded = () => {
    setIsFilterExpanded(prev => {
      const next = !prev;
      try {
        localStorage.setItem("tms_lo_hang_filter_expanded", String(next));
      } catch (e) {}
      return next;
    });
  };

  const isFilterActive = useMemo(() => {
    const defaultFrom = getLocalYMD(0);
    const defaultTo = getLocalYMD(1);
    return Boolean(
      (search && search.trim() !== "") ||
      (maKhachHang && maKhachHang !== "") ||
      (soToKhai && soToKhai.trim() !== "") ||
      (soBookBill && soBookBill.trim() !== "") ||
      (soChi && soChi.trim() !== "") ||
      (saleFilter && saleFilter.trim() !== "") ||
      (loaiHangFilter && loaiHangFilter !== "") ||
      (ngayKeoVeTu && ngayKeoVeTu !== defaultFrom) ||
      (ngayKeoVeDen && ngayKeoVeDen !== defaultTo)
    );
  }, [search, maKhachHang, soToKhai, soBookBill, soChi, saleFilter, loaiHangFilter, ngayKeoVeTu, ngayKeoVeDen]);

  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 150;
  
  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedLoHang, setSelectedLoHang] = useState<any>(null);
  const [viewId, setViewId] = useState<number | null>(null);
  const [isCopying, setIsCopying] = useState(false);
  const [requireDateChange, setRequireDateChange] = useState(false);
  const [copiedOriginalDate, setCopiedOriginalDate] = useState<string>("");

  // Layout enhancements
  const [selectedRowId, setSelectedRowId] = useState<number | null>(null);
  const [isCompact, setIsCompact] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const saved = localStorage.getItem("tms_lo_hang_compact");
    if (saved !== null) setIsCompact(saved === "true");
  }, []);

  const toggleCompact = () => {
    setIsCompact(prev => {
      const next = !prev;
      localStorage.setItem("tms_lo_hang_compact", String(next));
      return next;
    });
  };

  const selectedRow = useMemo(() => {
    if (!selectedRowId) return null;
    return data.find(item => item.id === selectedRowId) || null;
  }, [selectedRowId, data]);

  const handleRowClick = (row: any) => {
    if (selectedRowId === row.id) {
      setSelectedRowId(null);
    } else {
      setSelectedRowId(row.id);
    }
  };

  useEffect(() => {
    fetch("/api/khach-hang").then(res => res.json()).then(res => {
      if (res.data) setKhachHangs(res.data);
    });
  }, []);

  const fetchData = async () => {
    setLoading(true);
    setSelectedRowId(null); // clear selection on reload
    try {
      const query = new URLSearchParams({
        search,
        page: page.toString(),
      });
      if (ngayKeoVeTu && ngayKeoVeDen) {
        query.append("ngayKeoVe", `${ngayKeoVeTu}_${ngayKeoVeDen}`);
      } else if (ngayKeoVeTu) {
        query.append("ngayKeoVe", `${ngayKeoVeTu}_`);
      } else if (ngayKeoVeDen) {
        query.append("ngayKeoVe", `_${ngayKeoVeDen}`);
      }
      if (maKhachHang) query.append("maKhachHang", maKhachHang);
      if (soToKhai.trim()) query.append("soToKhai", soToKhai.trim());
      if (soBookBill.trim()) query.append("soBookBill", soBookBill.trim());
      if (soChi.trim()) query.append("soChi", soChi.trim());
      if (saleFilter.trim()) query.append("sale", saleFilter.trim());
      if (loaiHangFilter) query.append("loaiHang", loaiHangFilter);

      const res = await fetch(`/api/lo-hang?${query.toString()}`);
      if (res.status === 403) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }
      setAccessDenied(false);
      const json = await res.json();
      setData(json.data || []);
      setTotalCount(json.totalCount || 0);
      if (json.duplicateAlert && json.duplicateAlert.totalViolatingOrders > 0) {
        setDuplicateAlert(json.duplicateAlert);
        setShowDuplicatePopup(true);
      } else {
        setDuplicateAlert(null);
        setShowDuplicatePopup(false);
      }
      if (json.isDateLimited && json.dateLimitWindow) {
        setDateLimitWindow(json.dateLimitWindow);
        setNgayKeoVeTu((prev) =>
          !prev || prev < json.dateLimitWindow.min || prev > json.dateLimitWindow.max
            ? json.dateLimitWindow.min
            : prev
        );
        setNgayKeoVeDen((prev) =>
          !prev || prev < json.dateLimitWindow.min || prev > json.dateLimitWindow.max
            ? json.dateLimitWindow.max
            : prev
        );
      } else {
        setDateLimitWindow(null);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, ngayKeoVeTu, ngayKeoVeDen, maKhachHang, soToKhai, soBookBill, soChi, saleFilter, loaiHangFilter, page]);

  const handleOpenAdd = () => {
    setSelectedLoHang(null);
    setRequireDateChange(false);
    setCopiedOriginalDate("");
    setIsFormOpen(true);
  };

  const handleEdit = (loHang: any) => {
    setSelectedLoHang(loHang);
    setRequireDateChange(false);
    setCopiedOriginalDate("");
    setIsFormOpen(true);
  };

  const handleCopy = async (row: any) => {
    setIsCopying(true);
    try {
      const origDate = row.ngayKeoVe ? new Date(row.ngayKeoVe).toISOString().split("T")[0] : "";
      const rawGhiChu = (row.ghiChu || "").trim();
      const sanitizedGhiChu = /^Đã (cập nhật )?(gán|ghép) xe qua Điều xe$/i.test(rawGhiChu) ? null : (rawGhiChu || null);

      const res = await fetch("/api/lo-hang", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maKhachHang: row.maKhachHang || null,
          tenKhachHang: row.tenKhachHang || null,
          ngayDongTraHang: row.ngayDongTraHang || null,
          ngayKeoVe: origDate || null,
          gioHenLay: row.gioHenLay || null,
          tenHangHoa: row.tenHangHoa || "",
          soBookBill: row.soBookBill || null,
          soToKhai: row.soToKhai || null,
          soChi: row.soChi || null,
          soSeal: row.soSeal || null,
          daiLy: row.daiLy || null,
          loaiCont: row.loaiCont || "20DC",
          loaiHangHoa: row.loaiHangHoa || null,
          loaiHang: row.loaiHang || "Nhap",
          isHangChiDinh: Boolean(row.isHangChiDinh),
          hangTauId: row.hangTauId ?? null,
          cangNangId: row.cangNangId ?? null,
          cangNangText: row.cangNangText || null,
          cangHaId: row.cangHaId ?? null,
          cangHaText: row.cangHaText || null,
          diemDongTraHang: row.diemDongTraHang || null,
          loaiXeYeuCau: row.loaiXeYeuCau || null,
          ghiChu: sanitizedGhiChu,
          giaCuocVanChuyen: row.giaCuocVanChuyen ?? null,
          trangThai: "chua_gan_xe",
        }),
      });

      if (res.status === 403) {
        const json = await res.json();
        alert(json.error || "Bạn không có quyền thực hiện thao tác này");
        return;
      }

      if (res.ok) {
        const json = await res.json();
        const copiedLoHang = json.data;
        await fetchData();
        setSelectedLoHang(copiedLoHang);
        setCopiedOriginalDate(origDate);
        setRequireDateChange(true);
        setIsFormOpen(true);
      } else {
        const err = await res.json();
        alert(err.error || "Có lỗi xảy ra khi sao chép lô hàng");
      }
    } catch (error) {
      alert("Lỗi kết nối server khi sao chép lô hàng");
    } finally {
      setIsCopying(false);
    }
  };

  const handleView = (id: number) => {
    setViewId(id);
    setIsDetailsOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa lô hàng này?")) {
      const res = await fetch(`/api/lo-hang/${id}`, { method: "DELETE" });
      if (res.status === 403) {
        const json = await res.json();
        alert(json.error || "Bạn không có quyền thực hiện thao tác này");
        return;
      }
      if (res.ok) {
        setSelectedRowId(null);
        fetchData();
      }
    }
  };

  const handlePrint = async (id: number) => {
    try {
      const tplRes = await fetch("/api/mau-don-phieu");
      const tplData = await tplRes.json();
      const firstTemplate = tplData.data?.find((t:any) => t.loaiMau === "lenh_van_chuyen");
      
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

  const handleRefresh = () => { fetchData(); };

  const handleExportExcel = () => {
    if (!data || data.length === 0) {
      alert("Không có dữ liệu để xuất");
      return;
    }
    const headers = ["STT", "Ngày kế hoạch", "Giờ", "Khách hàng", "Hàng hóa", "Mã lô", "Loại xe", "Trạng thái"];
    const rows = data.map((item, index) => [
      index + 1,
      item.ngayKeoVe ? new Date(item.ngayKeoVe).toLocaleDateString("vi-VN") : "",
      item.gioHenLay || "",
      item.tenKhachHang || "",
      item.tenHangHoa || "",
      item.maLo || "",
      item.loaiCont || "",
      item.trangThai || ""
    ]);
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" 
      + [headers.join(","), ...rows.map(e => e.map(cell => '"' + (cell || "").toString().replace(/"/g, '""') + '"').join(","))].join("\n");
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Danh_sach_lo_hang_" + new Date().getTime() + ".csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };



  const stats = useMemo(() => {
    let nhapFcl = 0,
      nhapLcl = 0,
      xuatFcl = 0,
      xuatLcl = 0,
      chuyenKho = 0,
      noiDia = 0,
      chiDinh = 0,
      cont20 = 0,
      cont40 = 0,
      cont45 = 0;
    data.forEach((item) => {
      const lh = (item.loaiHang || "").trim().toLowerCase();
      if (lh === "nhapfcl" || lh === "nhap") nhapFcl++;
      else if (lh === "nhaplcl" || lh === "nhap l") nhapLcl++;
      else if (lh === "xuatfcl" || lh === "xuat") xuatFcl++;
      else if (lh === "xuatlcl" || lh === "xuat l") xuatLcl++;
      else if (lh === "chuyenkho") chuyenKho++;
      else if (lh === "noidia") noiDia++;
      else if (lh === "chidinh" || item.isHangChiDinh) chiDinh++;

      const lc = (item.loaiCont || "").trim().toUpperCase();
      if (lc.startsWith("20")) cont20++;
      else if (lc.startsWith("40")) cont40++;
      else if (lc.startsWith("45")) cont45++;
    });
    return {
      t: data.length,
      nhapFcl,
      nhapLcl,
      xuatFcl,
      xuatLcl,
      chuyenKho,
      noiDia,
      chiDinh,
      cont20,
      cont40,
      cont45,
    };
  }, [data]);

  const totalPages = Math.ceil(totalCount / limit);

  if (accessDenied) {
    return (
      <div className="pb-12 space-y-6">
        <PageHeader 
        title="Danh sách lô hàng"
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Điều hành", href: "/lo-hang" },
          { label: "Lô hàng" },
        ]}
      />
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-md shadow-sm">
          <div className="flex-shrink-0">
            <svg className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div className="ml-4">
            <h3 className="text-lg font-medium text-red-800">Truy cập bị từ chối</h3>
            <div className="mt-2 text-red-700">
              <p>Bạn không có quyền xem dữ liệu này. Vui lòng liên hệ Admin để được cấp quyền.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 overflow-hidden bg-slate-50">
      {/* 1. Header gọn gàng (tiêu đề + breadcrumb 1 hàng) */}
      <div className="bg-white border-b px-3 py-1 flex items-center justify-between shadow-sm flex-shrink-0 z-20">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-bold text-gray-800 tracking-tight uppercase leading-none">Danh sách lô hàng</h1>
          <nav className="flex items-center text-[11px] text-gray-400 uppercase">
            <Link href="/" className="hover:text-blue-600 hover:underline">Trang chủ</Link>
            <ChevronRight className="w-3 h-3 mx-1 text-gray-300" />
            <Link href="/lo-hang" className="hover:text-blue-600 hover:underline">Điều hành</Link>
            <ChevronRight className="w-3 h-3 mx-1 text-gray-300" />
            <span className="text-gray-600 font-medium">Lô hàng</span>
          </nav>
        </div>
      </div>

      {/* 2. Top Controls: Bộ lọc + Toolbar */}
      <div className="px-2.5 pt-1 pb-0.5 flex-shrink-0 space-y-1">
        {/* Bộ lọc (Expandable, thu gọn mặc định) */}
        <div className="bg-white rounded border border-gray-200 shadow-sm overflow-hidden transition-all duration-200">
          <button
            type="button"
            onClick={toggleFilterExpanded}
            className="w-full flex items-center justify-between px-2.5 py-1 bg-white hover:bg-slate-50 transition-colors text-xs font-semibold text-slate-700 cursor-pointer select-none"
          >
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-blue-600" />
              <span>Bộ lọc</span>
              {isFilterActive && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                  Đang lọc
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-normal">
              <span>{isFilterExpanded ? "Thu gọn" : "Mở rộng"}</span>
              <ChevronDown
                className={clsx(
                  "w-3.5 h-3.5 text-slate-500 transition-transform duration-200",
                  isFilterExpanded && "rotate-180"
                )}
              />
            </div>
          </button>

          {isFilterExpanded && (
            <div className="p-2 border-t border-gray-100 animate-in fade-in duration-150">
              <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-9 gap-1.5">
                <div>
                  <label className="block text-[10px] font-medium text-gray-500 mb-0.5 truncate">Tìm kiếm</label>
                  <div className="relative">
                    <Search className="absolute left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Mã lô, mô tả..."
                      value={search}
                      onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                      className="pl-5 pr-1.5 py-0.5 h-6 w-full border rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-500 mb-0.5 truncate">Từ ngày</label>
                  <input 
                    type="date" 
                    min={dateLimitWindow?.min}
                    max={dateLimitWindow?.max}
                    value={ngayKeoVeTu}
                    onChange={(e) => { setNgayKeoVeTu(e.target.value); setPage(1); }}
                    className="px-1.5 py-0.5 h-6 w-full border rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-500 mb-0.5 truncate">Đến ngày</label>
                  <input 
                    type="date" 
                    min={dateLimitWindow?.min}
                    max={dateLimitWindow?.max}
                    value={ngayKeoVeDen}
                    onChange={(e) => { setNgayKeoVeDen(e.target.value); setPage(1); }}
                    className="px-1.5 py-0.5 h-6 w-full border rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-500 mb-0.5 truncate">Khách hàng</label>
                  <select
                    value={maKhachHang}
                    onChange={(e) => { setMaKhachHang(e.target.value); setPage(1); }}
                    className="px-1.5 py-0.5 h-6 w-full border rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  >
                    <option value="">-- Tất cả --</option>
                    {khachHangs.map(k => (
                      <option key={k.maKhachHang} value={k.maKhachHang}>{k.tenKhachHang}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-500 mb-0.5 truncate">Số tờ khai</label>
                  <input
                    type="text"
                    placeholder="Số tờ khai..."
                    value={soToKhai}
                    onChange={(e) => { setSoToKhai(e.target.value); setPage(1); }}
                    className="px-1.5 py-0.5 h-6 w-full border rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-500 mb-0.5 truncate">Booking/Bill</label>
                  <input
                    type="text"
                    placeholder="Booking/Bill..."
                    value={soBookBill}
                    onChange={(e) => { setSoBookBill(e.target.value); setPage(1); }}
                    className="px-1.5 py-0.5 h-6 w-full border rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-500 mb-0.5 truncate">Chi tiết hàng/CON&apos;T #</label>
                  <input
                    type="text"
                    placeholder="Chi tiết hàng/CON'T #..."
                    value={soChi}
                    onChange={(e) => { setSoChi(e.target.value); setPage(1); }}
                    className="px-1.5 py-0.5 h-6 w-full border rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-500 mb-0.5 truncate">Sale</label>
                  <input
                    type="text"
                    placeholder="Tên nhân viên sale..."
                    value={saleFilter}
                    onChange={(e) => { setSaleFilter(e.target.value); setPage(1); }}
                    className="px-1.5 py-0.5 h-6 w-full border rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-medium text-gray-500 mb-0.5 truncate">Phân loại</label>
                  <select
                    value={loaiHangFilter}
                    onChange={(e) => { setLoaiHangFilter(e.target.value); setPage(1); }}
                    className="px-1.5 py-0.5 h-6 w-full border rounded text-[11px] focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  >
                    <option value="">-- Tất cả --</option>
                    <option value="NhapFCL">Nhập FCL</option>
                    <option value="NhapLCL">Nhập LCL</option>
                    <option value="XuatFCL">Xuất FCL</option>
                    <option value="XuatLCL">Xuất LCL</option>
                    <option value="NoiDia">Nội địa</option>
                    <option value="ChuyenKho">Chuyển kho</option>
                    <option value="ChiDinh">Chỉ định</option>
                    <option value="NhapAIR">Nhập AIR</option>
                    <option value="XuatAIR">Xuất AIR</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 1. Toolbar (1 hàng) */}
        <div className="bg-white rounded border border-gray-200 px-2 py-0.5 flex items-center justify-between gap-1.5 shadow-sm flex-nowrap overflow-x-auto hide-x-scrollbar">
          <div className="flex items-center gap-1.5 flex-nowrap">
            {canAdd && (
              <button
                onClick={handleOpenAdd}
                className="flex items-center px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 mr-1 text-green-600" />
                Thêm
              </button>
            )}
            
            {canAdd && <div className="w-px h-4 bg-gray-300 mx-0.5"></div>}
            
            {canEdit && (
              <button
                disabled={!selectedRow}
                onClick={() => selectedRow && handleEdit(selectedRow)}
                className={clsx(
                  "flex items-center px-2.5 py-1 border rounded text-xs font-medium transition-colors whitespace-nowrap",
                  selectedRow ? "bg-white hover:bg-gray-50 border-gray-200 text-gray-700" : "bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed"
                )}
              >
                <Edit className={clsx("w-3.5 h-3.5 mr-1", selectedRow ? "text-blue-600" : "text-gray-300")} />
                Sửa
              </button>
            )}
            {canAdd && (
              <button
                disabled={!selectedRow || isCopying}
                onClick={() => selectedRow && handleCopy(selectedRow)}
                className={clsx(
                  "flex items-center px-2.5 py-1 border rounded text-xs font-medium transition-colors whitespace-nowrap",
                  selectedRow && !isCopying ? "bg-white hover:bg-gray-50 border-gray-200 text-gray-700" : "bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed"
                )}
              >
                <Copy className={clsx("w-3.5 h-3.5 mr-1", selectedRow && !isCopying ? "text-cyan-600" : "text-gray-300")} />
                {isCopying ? "Đang copy..." : "Copy"}
              </button>
            )}
            {canDelete && (
              <button
                disabled={!selectedRow}
                onClick={() => selectedRow && handleDelete(selectedRow.id)}
                className={clsx(
                  "flex items-center px-2.5 py-1 border rounded text-xs font-medium transition-colors whitespace-nowrap",
                  selectedRow ? "bg-white hover:bg-gray-50 border-gray-200 text-gray-700" : "bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed"
                )}
              >
                <Trash2 className={clsx("w-3.5 h-3.5 mr-1", selectedRow ? "text-red-600" : "text-gray-300")} />
                Xóa
              </button>
            )}
            {canPrint && (
              <button
                disabled={!selectedRow}
                onClick={() => selectedRow && handlePrint(selectedRow.id)}
                className={clsx(
                  "flex items-center px-2.5 py-1 border rounded text-xs font-medium transition-colors whitespace-nowrap",
                  selectedRow ? "bg-white hover:bg-gray-50 border-gray-200 text-gray-700" : "bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed"
                )}
              >
                <Printer className={clsx("w-3.5 h-3.5 mr-1", selectedRow ? "text-purple-600" : "text-gray-300")} />
                In lệnh
              </button>
            )}
            
            {canExport && <div className="w-px h-4 bg-gray-300 mx-0.5"></div>}
            
            {canExport && (
              <button 
                onClick={handleExportExcel} 
                className="flex items-center px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 mr-1 text-teal-600" />
                Xuất Excel
              </button>
            )}
          </div>
          
          {/* 4. Compact Toggle */}
          <div className="flex items-center flex-shrink-0">
            <button
              onClick={toggleCompact}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 border rounded hover:bg-gray-50 transition-colors bg-white whitespace-nowrap"
              title="Chuyển đổi chế độ xem Gọn/Thoáng"
            >
              {!isMounted ? <Columns className="w-3.5 h-3.5" /> : isCompact ? <LayoutTemplate className="w-3.5 h-3.5" /> : <Columns className="w-3.5 h-3.5" />}
              <span>{!isMounted ? "Gọn" : isCompact ? "Thoáng" : "Gọn"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. VÙNG BẢNG CHIẾM HẾT CHIỀU CAO CÒN LẠI: flex-1, min-h-0, overflow-hidden */}
      <div className="flex-1 min-h-0 px-2 py-0.5 flex flex-col overflow-hidden">
        {loading ? (
          <div className="flex-1 bg-white rounded border border-gray-200 p-8 flex items-center justify-center text-gray-500 font-medium text-sm">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-2"></div>
            Đang tải dữ liệu...
          </div>
        ) : data.length === 0 ? (
          <div className="flex-1 bg-white rounded border border-gray-200 p-8 flex items-center justify-center text-gray-500 font-medium text-sm">
            Không tìm thấy lô hàng nào phù hợp
          </div>
        ) : (
          <LoHangTable 
            data={data}
            loading={loading} 
            onEdit={canEdit ? handleEdit : undefined}
            onView={handleView}
            onRefresh={handleRefresh}
            onRowClick={handleRowClick}
            onRowDoubleClick={canEdit ? handleEdit : undefined}
            selectedRowId={selectedRowId || undefined}
            isCompact={isCompact}
            onDelete={canDelete ? handleDelete : undefined}
            onPrint={canPrint ? handlePrint : undefined}
            canEditPhone={canEditPhone}
          />
        )}
      </div>

      {/* 4. THANH PHÂN TRANG DÍNH ĐÁY: flex-shrink-0 */}
      <div className="flex-shrink-0 bg-white border-t border-gray-200 px-3 py-1 flex justify-between items-center z-20 text-xs shadow-sm">
        <div className="text-gray-600">
          Hiển thị trang <span className="font-semibold text-gray-800">{page}</span> / <span className="font-semibold text-gray-800">{totalPages || 1}</span> (tổng <span className="font-semibold text-blue-600">{totalCount}</span> bản ghi)
        </div>
        <div className="flex items-center space-x-1.5">
          <button
            disabled={page === 1}
            onClick={() => setPage(p => p - 1)}
            className="px-2.5 py-1 border border-gray-200 rounded disabled:opacity-40 hover:bg-gray-50 text-xs font-medium transition-colors"
          >
            Trước
          </button>
          <span className="px-2 py-0.5 text-xs text-gray-500">
            {page} / {totalPages || 1}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage(p => p + 1)}
            className="px-2.5 py-1 border border-gray-200 rounded disabled:opacity-40 hover:bg-gray-50 text-xs font-medium transition-colors"
          >
            Tiếp
          </button>
        </div>
      </div>

      {/* 5. STATUS BAR DÍNH ĐÁY: flex-shrink-0 */}
      <div className="flex-shrink-0 bg-slate-800 text-white border-t border-slate-700 z-30">
        <div className="flex flex-wrap items-center justify-between px-4 py-1 text-xs font-medium">
          <div className="flex items-center divide-x divide-slate-600 overflow-x-auto hide-x-scrollbar py-0.5">
            <div className="pr-2.5 text-slate-300 whitespace-nowrap">Tổng lô hàng: <span className="text-white font-bold ml-1">{stats.t}</span></div>
            <div className="px-2.5 text-blue-300 whitespace-nowrap">Nhập FCL: <span className="text-white font-bold ml-1">{stats.nhapFcl}</span></div>
            <div className="px-2.5 text-sky-300 whitespace-nowrap">Nhập LCL: <span className="text-white font-bold ml-1">{stats.nhapLcl}</span></div>
            <div className="px-2.5 text-emerald-300 whitespace-nowrap">Xuất FCL: <span className="text-white font-bold ml-1">{stats.xuatFcl}</span></div>
            <div className="px-2.5 text-teal-300 whitespace-nowrap">Xuất LCL: <span className="text-white font-bold ml-1">{stats.xuatLcl}</span></div>
            <div className="px-2.5 text-purple-300 whitespace-nowrap">Chuyển Kho: <span className="text-white font-bold ml-1">{stats.chuyenKho}</span></div>
            <div className="px-2.5 text-slate-300 whitespace-nowrap">Nội địa: <span className="text-white font-bold ml-1">{stats.noiDia}</span></div>
            <div className="px-2.5 text-yellow-300 whitespace-nowrap">Chỉ định: <span className="text-white font-bold ml-1">{stats.chiDinh}</span></div>
            <div className="px-2.5 text-amber-300 whitespace-nowrap">CON&apos;T 20: <span className="text-white font-bold ml-1">{stats.cont20}</span></div>
            <div className="px-2.5 text-indigo-300 whitespace-nowrap">CON&apos;T 40: <span className="text-white font-bold ml-1">{stats.cont40}</span></div>
            <div className="pl-2.5 text-rose-300 whitespace-nowrap">CON&apos;T 45: <span className="text-white font-bold ml-1">{stats.cont45}</span></div>
          </div>
        </div>
      </div>

      {isFormOpen && (
        <LoHangFormModal
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setRequireDateChange(false);
            setCopiedOriginalDate("");
          }}
          initialData={selectedLoHang}
          onSuccess={handleRefresh}
          requireDateChange={requireDateChange}
          originalNgayKeoVe={copiedOriginalDate}
        />
      )}

      {isDetailsOpen && viewId && (
        <LoHangDetailsModal
          isOpen={isDetailsOpen}
          onClose={() => setIsDetailsOpen(false)}
          id={viewId}
        />
      )}

      <DuplicateAlertPopup
        alert={duplicateAlert}
        visible={showDuplicatePopup}
        onClose={() => setShowDuplicatePopup(false)}
      />
    </div>
  );
}
