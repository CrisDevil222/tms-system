"use client";
import { usePermissions } from "@/hooks/usePermissions";

import { useState, useEffect, useMemo } from "react";
import { Plus, Search, Filter } from "lucide-react";
import LoHangTable from "./components/LoHangTable";
import LoHangFormModal from "./components/LoHangFormModal";
import LoHangDetailsModal from "./components/LoHangDetailsModal";
import PageHeader from "@/components/ui/PageHeader";

const FCL_CONT_TYPES = ['20DC', '40DC', '40HC', '45HC'];

export default function LoHangPage() { 
  const { can } = usePermissions();

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  
  // Filters
  const [search, setSearch] = useState("");
  const [ngayKeoVeTu, setNgayKeoVeTu] = useState(() => new Date().toISOString().split('T')[0]);
  const [ngayKeoVeDen, setNgayKeoVeDen] = useState(() => new Date().toISOString().split('T')[0]);
  const [maKhachHang, setMaKhachHang] = useState("");
  const [khachHangs, setKhachHangs] = useState<any[]>([]);
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 150;
  
  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [selectedLoHang, setSelectedLoHang] = useState<any>(null);
  const [viewId, setViewId] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/khach-hang").then(res => res.json()).then(res => {
      if (res.data) setKhachHangs(res.data);
    });
  }, []);

  const fetchData = async () => {
    setLoading(true);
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

  const handleRefresh = () => {
    fetchData();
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
    <div className="pb-12">
      <PageHeader 
        title="Danh sách lô hàng"
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Điều hành", href: "/lo-hang" },
          { label: "Lô hàng" },
        ]}
      />

        
      
      <div className="bg-white rounded-lg shadow-sm border p-4 mb-4 flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3 w-full md:w-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm kiếm mã lô, mô tả..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 w-full sm:w-64 text-sm"
            />
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Từ:</span>
            <input 
              type="date" 
              value={ngayKeoVeTu}
              onChange={(e) => setNgayKeoVeTu(e.target.value)}
              className="px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
            />
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Đến:</span>
            <input 
              type="date" 
              value={ngayKeoVeDen}
              onChange={(e) => setNgayKeoVeDen(e.target.value)}
              className="px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
            />
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-600">Khách:</span>
            <select
              value={maKhachHang}
              onChange={(e) => setMaKhachHang(e.target.value)}
              className="px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm max-w-[200px]"
            >
              <option value="">-- Tất cả --</option>
              {khachHangs.map(k => (
                <option key={k.maKhachHang} value={k.maKhachHang}>{k.maKhachHang}</option>
              ))}
            </select>
          </div>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 w-full md:w-auto justify-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Thêm lô hàng
        </button>
      </div>

      <div className="space-y-6">
        {loading ? (
          <div className="bg-white rounded-lg shadow-sm border p-8 text-center text-gray-500">
            Đang tải dữ liệu...
          </div>
        ) : data.length === 0 ? (
          <div className="bg-white rounded-lg shadow-sm border p-8 text-center text-gray-500">
            Không tìm thấy lô hàng nào phù hợp
          </div>
        ) : (
          Object.entries(groupedData).map(([groupName, groupData]) => {
            if (groupData.length === 0) return null;
            return (
              <div key={groupName} className="bg-white rounded-lg shadow-sm border">
                <div className="bg-gray-50 px-4 py-3 border-b">
                  <h2 className="text-sm font-bold text-gray-700">{groupName} ({groupData.length})</h2>
                </div>
                <LoHangTable 
                  data={groupData} 
                  loading={loading} 
                  onEdit={handleEdit}
                  onView={handleView}
                  onRefresh={handleRefresh}
                />
              </div>
            );
          })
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