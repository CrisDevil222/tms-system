"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Search, Edit2, Trash2, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import CatalogExcelImportButton from "@/components/ui/CatalogExcelImportButton";
import DataTable from "@/components/ui/DataTable";
import { createColumnHelper } from "@tanstack/react-table";
import NhaThauFormModal from "./components/NhaThauFormModal";

const columnHelper = createColumnHelper<any>();

export default function NhaThauPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/nha-thau?search=${encodeURIComponent(search)}`);
      const json = await res.json();
      setData(json.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchData]);

  const handleDelete = async (id: number) => {
    if (!confirm("Bạn có chắc chắn muốn xóa nhà thầu này?")) return;
    try {
      const res = await fetch(`/api/nha-thau/${id}`, { method: "DELETE" });
      if (res.ok) fetchData();
      else alert("Lỗi khi xóa");
    } catch {
      alert("Lỗi kết nối");
    }
  };

  const columns = [
    columnHelper.accessor("maNhaThau", {
      header: "Tên nhà thầu",
      cell: (info) => (
        <div className="max-w-[320px] truncate font-medium text-slate-900" title={info.getValue() || ""}>
          {info.getValue() || "-"}
        </div>
      ),
    }),
    columnHelper.accessor("tenNhaThau", {
      header: "Mã nhà thầu",
      cell: (info) => <span className="font-semibold text-blue-700 whitespace-nowrap">{info.getValue()}</span>,
    }),
    columnHelper.accessor("soDienThoai", {
      header: "SĐT",
      cell: (info) => <span className="whitespace-nowrap">{info.getValue() || "-"}</span>,
    }),
    columnHelper.accessor("diaChi", {
      header: "Địa chỉ",
      cell: (info) => (
        <div className="max-w-[260px] truncate text-slate-600" title={info.getValue() || ""}>
          {info.getValue() || "-"}
        </div>
      ),
    }),
    columnHelper.accessor("ghiChu", {
      header: "Ghi chú",
      cell: (info) => (
        <div className="max-w-[160px] truncate text-slate-500" title={info.getValue() || ""}>
          {info.getValue() || "-"}
        </div>
      ),
    }),
    columnHelper.display({
      id: "actions",
      header: "Thao tác",
      cell: (info) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setEditingItem(info.row.original);
              setIsModalOpen(true);
            }}
            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
            title="Sửa"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDelete(info.row.original.id)}
            className="p-1 text-red-600 hover:bg-red-50 rounded"
            title="Xóa"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
    }),
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <PageHeader
        title="Danh sách nhà thầu"
        breadcrumbs={[
          { label: "Danh mục", href: "#" },
          { label: "Danh sách nhà thầu" },
        ]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="relative w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Tìm theo tên, mã nhà thầu..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition text-sm"
                />
              </div>
              <span className="text-xs font-medium text-slate-500 whitespace-nowrap bg-slate-100 px-2.5 py-1 rounded-full">
                Tổng: {data.length}
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <CatalogExcelImportButton entity="nha-thau" onSuccess={fetchData} />
              <button
                onClick={() => {
                  setEditingItem(null);
                  setIsModalOpen(true);
                }}
                className="w-full sm:w-auto px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg flex items-center justify-center font-medium shadow-sm transition"
              >
                <Plus className="w-4 h-4 mr-2" />
                Thêm mới
              </button>
            </div>
          </div>

          <div className="p-0">
            {loading ? (
              <div className="py-12 flex justify-center text-gray-400">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : (
              <DataTable columns={columns} data={data} />
            )}
          </div>
        </div>
      </div>

      <NhaThauFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={editingItem}
        onSuccess={fetchData}
      />
    </div>
  );
}
