"use client";
import { usePermissions } from "@/hooks/usePermissions";
import { useState, useEffect, useMemo } from "react";
import { Plus, Search, Filter, ChevronDown, Edit, Trash2, Printer, Download, LayoutTemplate, Columns } from "lucide-react";
import LoHangTable from "./components/LoHangTable";
import LoHangFormModal from "./components/LoHangFormModal";
import LoHangDetailsModal from "./components/LoHangDetailsModal";
import PageHeader from "@/components/ui/PageHeader";
import clsx from "clsx";

const FCL_CONT_TYPES = ['20DC', '40DC', '40HC', '45HC'];

export default function LoHangPage() { 
  const { can } = usePermissions();

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  
  // Filters
  const [search, setSearch] = useState("");
  const [ngayKeoVeTu, setNgayKeoVeTu] = useState('2024-01-01');
  const [ngayKeoVeDen, setNgayKeoVeDen] = useState('2026-12-31');
  const [maKhachHang, setMaKhachHang] = useState("");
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
    return Boolean(
      (search && search.trim() !== "") ||
      (maKhachHang && maKhachHang !== "") ||
      (ngayKeoVeTu && ngayKeoVeTu !== "2024-01-01") ||
      (ngayKeoVeDen && ngayKeoVeDen !== "2026-12-31")
    );
  }, [search, maKhachHang, ngayKeoVeTu, ngayKeoVeDen]);

  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 150;
  
  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedLoHang, setSelectedLoHang] = useState<any>(null);
  const [viewId, setViewId] = useState<number | null>(null);

  // Layout enhancements
  const [selectedRowId, setSelectedRowId] = useState<number | null>(null);
  const [isCompact, setIsCompact] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const saved = localStorage.getItem("tms_lo_hang_compact");
    if (saved === "true") setIsCompact(true);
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
        query.append("ngayKeoVe", ngayKeoVeTu);
      }
      if (maKhachHang) query.append("maKhachHang", maKhachHang);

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
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, ngayKeoVeTu, ngayKeoVeDen, maKhachHang, page]);

  const handleOpenAdd = () => {
    setSelectedLoHang(null);
    setIsFormOpen(true);
  };

  const handleEdit = (loHang: any) => {
    setSelectedLoHang(loHang);
    setIsFormOpen(true);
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
    const headers = ["STT", "Ngày kế hoạch", "Giờ", "Khách hàng", "Hàng hóa", "Mã lô", "Loại Cont", "Trạng thái"];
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


  // Group data
  const groupedData = useMemo(() => {
    const groups: Record<string, any[]> = {
      "HÀNG CHỈ ĐỊNH": [],
      "FCL NHẬP": [],
      "FCL XUẤT": [],
      "LCL NHẬP SEA/AIR": [],
      "LCL XUẤT SEA/AIR": [],
      "KHÁC": []
    };

    data.forEach(item => {
      if (item.isHangChiDinh) {
        groups["HÀNG CHỈ ĐỊNH"].push(item);
      } else if (item.loaiHang === 'Nhap' && FCL_CONT_TYPES.includes(item.loaiCont)) {
        groups["FCL NHẬP"].push(item);
      } else if (item.loaiHang === 'Xuat' && FCL_CONT_TYPES.includes(item.loaiCont)) {
        groups["FCL XUẤT"].push(item);
      } else if (item.loaiHang === 'Nhap' && item.loaiHangHoa === 'le') {
        groups["LCL NHẬP SEA/AIR"].push(item);
      } else if (item.loaiHang === 'Xuat' && item.loaiHangHoa === 'le') {
        groups["LCL XUẤT SEA/AIR"].push(item);
      } else {
        groups["KHÁC"].push(item);
      }
    });

    return groups;
  }, [data]);

  const stats = useMemo(() => {
    let nhap = 0, xuat = 0, cont20 = 0, cont40 = 0, cont45 = 0;
    data.forEach(item => {
      if (item.loaiHang === 'Nhap') nhap++;
      if (item.loaiHang === 'Xuat') xuat++;
      if (item.loaiCont === '20DC') cont20++;
      if (item.loaiCont === '40DC' || item.loaiCont === '40HC') cont40++;
      if (item.loaiCont === '45HC') cont45++;
    });
    return { t: data.length, nhap, xuat, cont20, cont40, cont45 };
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
    <div className="pb-24">
      <PageHeader 
        title="Danh sách lô hàng"
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Điều hành", href: "/lo-hang" },
          { label: "Lô hàng" },
        ]}
      />

      {/* 3. Expandable Filter Block */}
      <div className="bg-white rounded-lg shadow-sm border mb-4 overflow-hidden transition-all duration-200">
        <button
          type="button"
          onClick={toggleFilterExpanded}
          className="w-full flex items-center justify-between px-4 py-2.5 bg-white hover:bg-slate-50 transition-colors text-sm font-semibold text-slate-700 cursor-pointer select-none"
        >
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-blue-600" />
            <span>Bộ lọc</span>
            {isFilterActive && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                Đang áp dụng lọc
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500 font-normal">
            <span>{isFilterExpanded ? "Thu gọn" : "Mở rộng"}</span>
            <ChevronDown
              className={clsx(
                "w-4 h-4 text-slate-500 transition-transform duration-200",
                isFilterExpanded && "rotate-180"
              )}
            />
          </div>
        </button>

        {isFilterExpanded && (
          <div className="p-4 border-t border-gray-100 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Tìm kiếm</label>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Mã lô, mô tả..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="pl-8 pr-3 py-1.5 w-full border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Từ ngày</label>
                <input 
                  type="date" 
                  value={ngayKeoVeTu}
                  onChange={(e) => setNgayKeoVeTu(e.target.value)}
                  className="px-3 py-1.5 w-full border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Đến ngày</label>
                <input 
                  type="date" 
                  value={ngayKeoVeDen}
                  onChange={(e) => setNgayKeoVeDen(e.target.value)}
                  className="px-3 py-1.5 w-full border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Khách hàng</label>
                <select
                  value={maKhachHang}
                  onChange={(e) => setMaKhachHang(e.target.value)}
                  className="px-3 py-1.5 w-full border rounded text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="">-- Tất cả --</option>
                  {khachHangs.map(k => (
                    <option key={k.maKhachHang} value={k.maKhachHang}>{k.tenKhachHang}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 1. Toolbar */}
      <div className="bg-white rounded-t-lg shadow-sm border border-b-0 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={handleOpenAdd}
            className="flex items-center px-3 py-1.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded-md text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4 mr-1.5 text-green-600" />
            Thêm
          </button>
          
          <div className="w-px h-5 bg-gray-300 mx-1"></div>
          
          <button
            disabled={!selectedRow}
            onClick={() => selectedRow && handleEdit(selectedRow)}
            className={clsx(
              "flex items-center px-3 py-1.5 border rounded-md text-sm font-medium transition-colors",
              selectedRow ? "bg-white hover:bg-gray-50 border-gray-200 text-gray-700" : "bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed"
            )}
          >
            <Edit className={clsx("w-4 h-4 mr-1.5", selectedRow ? "text-blue-600" : "text-gray-300")} />
            Sửa
          </button>
          <button
            disabled={!selectedRow}
            onClick={() => selectedRow && handleDelete(selectedRow.id)}
            className={clsx(
              "flex items-center px-3 py-1.5 border rounded-md text-sm font-medium transition-colors",
              selectedRow ? "bg-white hover:bg-gray-50 border-gray-200 text-gray-700" : "bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed"
            )}
          >
            <Trash2 className={clsx("w-4 h-4 mr-1.5", selectedRow ? "text-red-600" : "text-gray-300")} />
            Xóa
          </button>
          <button
            disabled={!selectedRow}
            onClick={() => selectedRow && handlePrint(selectedRow.id)}
            className={clsx(
              "flex items-center px-3 py-1.5 border rounded-md text-sm font-medium transition-colors",
              selectedRow ? "bg-white hover:bg-gray-50 border-gray-200 text-gray-700" : "bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed"
            )}
          >
            <Printer className={clsx("w-4 h-4 mr-1.5", selectedRow ? "text-purple-600" : "text-gray-300")} />
            In lệnh
          </button>
          
          <div className="w-px h-5 bg-gray-300 mx-1"></div>
          
          <button onClick={handleExportExcel} className="flex items-center px-3 py-1.5 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded-md text-sm font-medium transition-colors"><Download className="w-4 h-4 mr-1.5 text-teal-600" /> Xuất Excel </button>
        </div>
        
        {/* 4. Compact Toggle */}
        <div className="flex items-center">
          <button
            onClick={toggleCompact}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-gray-900 border rounded-md hover:bg-gray-50 transition-colors bg-white"
            title="Chuyển đổi chế độ xem Gọn/Thoáng"
          >
            {!isMounted ? <Columns className="w-4 h-4" /> : isCompact ? <LayoutTemplate className="w-4 h-4" /> : <Columns className="w-4 h-4" />}
            {!isMounted ? "Gọn" : isCompact ? "Thoáng" : "Gọn"}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="bg-white rounded-b-lg shadow-sm border border-t-0 p-8 text-center text-gray-500">
            Đang tải dữ liệu...
          </div>
        ) : data.length === 0 ? (
          <div className="bg-white rounded-b-lg shadow-sm border border-t-0 p-8 text-center text-gray-500">
            Không tìm thấy lô hàng nào phù hợp
          </div>
        ) : (
          <LoHangTable 
            data={data}
            groupedData={groupedData}
            loading={loading} 
            onEdit={handleEdit}
            onView={handleView}
            onRefresh={handleRefresh}
            onRowClick={handleRowClick}
            selectedRowId={selectedRowId || undefined}
            isCompact={isCompact}
            onDelete={handleDelete}
            onPrint={handlePrint}
          />
        )}
      </div>

      {!loading && totalPages > 1 && (
        <div className="mt-4 flex justify-between items-center bg-white p-4 rounded-lg shadow-sm border">
          <div className="text-sm text-gray-600">
            Hiển thị trang {page} / {totalPages} (tổng {totalCount} bản ghi)
          </div>
          <div className="flex space-x-2">
            <button
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="px-3 py-1 border rounded-md disabled:opacity-50 hover:bg-gray-50 text-sm"
            >
              Trước
            </button>
            <button
              disabled={page === totalPages}
              onClick={() => setPage(p => p + 1)}
              className="px-3 py-1 border rounded-md disabled:opacity-50 hover:bg-gray-50 text-sm"
            >
              Tiếp
            </button>
          </div>
        </div>
      )}

      {/* 2. Status Bar */}
      <div className="fixed bottom-0 left-0 right-0 md:left-64 bg-slate-800 text-white shadow-lg border-t border-slate-700 z-40 transition-all duration-300">
        <div className="flex flex-wrap items-center justify-between px-4 py-2 text-xs md:text-sm font-medium">
          <div className="flex items-center divide-x divide-slate-600">
            <div className="pr-3 text-slate-300">Tổng: <span className="text-white font-bold ml-1">{stats.t}</span></div>
            <div className="px-3 text-blue-300">Nhập: <span className="text-white font-bold ml-1">{stats.nhap}</span></div>
            <div className="px-3 text-green-300">Xuất: <span className="text-white font-bold ml-1">{stats.xuat}</span></div>
            <div className="px-3 text-amber-300">Cont 20': <span className="text-white font-bold ml-1">{stats.cont20}</span></div>
            <div className="px-3 text-purple-300">Cont 40': <span className="text-white font-bold ml-1">{stats.cont40}</span></div>
            <div className="pl-3 text-rose-300">Cont 45': <span className="text-white font-bold ml-1">{stats.cont45}</span></div>
          </div>
        </div>
      </div>

      {isFormOpen && (
        <LoHangFormModal
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          initialData={selectedLoHang}
          onSuccess={handleRefresh}
        />
      )}

      {isDetailsOpen && viewId && (
        <LoHangDetailsModal
          isOpen={isDetailsOpen}
          onClose={() => setIsDetailsOpen(false)}
          id={viewId}
        />
      )}
    </div>
  );
}
