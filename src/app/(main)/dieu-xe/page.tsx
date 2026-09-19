"use client";

import { useState, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import DieuXeFormModal from "./components/DieuXeFormModal";
import { createColumnHelper } from "@tanstack/react-table";
import { Search, Loader2, Truck } from "lucide-react";
import { format } from "date-fns";

const columnHelper = createColumnHelper<any>();

export default function DieuXePage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/lo-hang?trangThai=chua_gan_xe&search=${search}`);
      const json = await res.json();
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

  const columns = [
    columnHelper.accessor("maLo", { header: "Mã lô", cell: (info) => <span className="font-medium text-gray-800">{info.getValue()}</span> }),
    columnHelper.accessor("tenKhachHang", { header: "Khách hàng", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("ngayKeoVe", { header: "Ngày kéo về", cell: (info) => info.getValue() ? format(new Date(info.getValue()), "dd/MM/yyyy") : "-" }),
    columnHelper.accessor("loaiCont", { header: "Loại Cont", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("baiNang", { header: "Bãi nâng", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("diemDongTraHang", { header: "Điểm đóng trả", cell: (info) => info.getValue() || "-" }),
    columnHelper.display({
      id: "actions",
      header: "Thao tác",
      cell: (info) => (
        <button 
          onClick={() => { setEditingData(info.row.original); setIsModalOpen(true); }}
          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-sm flex items-center transition"
        >
          <Truck className="w-4 h-4 mr-1" />
          Gán xe
        </button>
      )
    }),
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <PageHeader 
        title="Điều xe" 
        breadcrumbs={[
          { label: "Điều hành", href: "#" },
          { label: "Điều xe" }
        ]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6 flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-sm text-gray-500 font-medium">Số lô hàng chưa gán xe</div>
            <div className="text-2xl font-bold text-gray-900">{data.length}</div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Tìm kiếm..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition text-sm"
              />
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

      <DieuXeFormModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={editingData}
        onSuccess={loadData}
      />
    </div>
  );
}

