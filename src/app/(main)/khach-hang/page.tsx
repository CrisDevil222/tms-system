"use client";

import { useState, useEffect, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import CatalogExcelImportButton from "@/components/ui/CatalogExcelImportButton";
import DataTable from "@/components/ui/DataTable";
import KhachHangFormModal from "./components/KhachHangFormModal";
import { createColumnHelper } from "@tanstack/react-table";
import { usePermissions } from "@/hooks/usePermissions";
import { Plus, Edit2, Trash2, Search } from "lucide-react";

const columnHelper = createColumnHelper<any>();

export default function KhachHangPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [editingData, setEditingData] = useState<any>(null);
  const { can } = usePermissions();

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/khach-hang?search=${search}`);
      if (res.status === 403) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }
      setAccessDenied(false);
      const json = await res.json();
      if (res.status === 403) {
        alert(json.error || "Bạn không có quyền xem chức năng này");
        setData([]);
        return;
      }
      if (json.data) setData(json.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const handleDelete = async (id: number) => {
    if (!confirm("Bạn có chắc muốn xóa bản ghi này?")) return;
    try {
      const res = await fetch(`/api/khach-hang/${id}`, { method: "DELETE" });
      if (res.status === 403) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }
      setAccessDenied(false);
      if (res.status === 403) {
        const json = await res.json();
        alert(json.error || "Bạn không có quyền thực hiện thao tác này");
        return;
      }
      if (res.ok) loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor("tenKhachHang", {
        header: "Tên viết tắt",
        cell: (info) => (
          <span className="font-medium text-gray-800">{info.getValue() || "-"}</span>
        )
      }),
      columnHelper.accessor("maSoThue", {
        header: "Mã số thuế",
        cell: (info) => info.getValue() || "-"
      }),
      columnHelper.accessor("diaChi", {
        header: "Địa chỉ ĐKKD",
        cell: (info) => (
          <div className="max-w-[160px] truncate" title={info.getValue() || ""}>
            {info.getValue() || "-"}
          </div>
        )
      }),
      columnHelper.accessor("diaChiGiaoHangChinh", {
        header: "Địa chỉ giao hàng",
        cell: (info) => (
          <div className="max-w-[180px] truncate" title={info.getValue() || ""}>
            {info.getValue() || "-"}
          </div>
        )
      }),
      columnHelper.accessor("soHopDongKinhTe", {
        header: "Số hợp đồng",
        cell: (info) => info.getValue() || "-"
      }),
      columnHelper.accessor("email", {
        header: "Liên hệ",
        cell: (info) => info.getValue() || "-"
      }),
      columnHelper.display({
        id: "actions",
        header: "Thao tác",
        cell: (info) => (
          <div className="flex items-center gap-2">
            {can("khach_hang", "sua") && (
              <button
                onClick={() => {
                  setEditingData(info.row.original);
                  setIsModalOpen(true);
                }}
                className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                title="Sửa"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            )}
            {can("khach_hang", "xoa") && (
              <button
                onClick={() => handleDelete(info.row.original.id)}
                className="p-1 text-red-600 hover:bg-red-50 rounded"
                title="Xóa"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )
      })
    ],
    [can]
  );

  if (accessDenied) {
    return <div className="p-6">Truy cập bị từ chối</div>;
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Quản lý Khách Hàng">
        <div className="flex items-center gap-4">
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Tìm kiếm..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-shadow"
            />
          </div>
          {can("khach_hang", "them") && (
            <>
              <CatalogExcelImportButton entity="khach-hang" onSuccess={loadData} />
              <button
                onClick={() => {
                  setEditingData(null);
                  setIsModalOpen(true);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
              >
                <Plus className="w-4 h-4" /> Thêm mới
              </button>
            </>
          )}
        </div>
      </PageHeader>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <DataTable columns={columns} data={data} loading={loading} />
      </div>

      <KhachHangFormModal
        readOnly={isReadOnly}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingData(null);
        }}
        initialData={editingData}
        onSuccess={() => {
          loadData();
          setIsModalOpen(false);
          setEditingData(null);
        }}
      />
    </div>
  );
}
