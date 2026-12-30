"use client";

import { useState, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import CatalogExcelImportButton from "@/components/ui/CatalogExcelImportButton";
import DataTable from "@/components/ui/DataTable";
import CangDepotFormModal from "./components/CangDepotFormModal";
import { createColumnHelper } from "@tanstack/react-table";
import { usePermissions } from "@/hooks/usePermissions";
import { exportCangDepotToExcel } from "@/lib/exportCangDepotExcel";
import { Plus, Edit2, Trash2, Search, Loader2, Download } from "lucide-react";

const columnHelper = createColumnHelper<any>();

export default function CangDepotPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState<any>(null);
  const { can } = usePermissions();

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      await exportCangDepotToExcel(data);
    } catch (error) {
      console.error(error);
      alert("Không thể xuất file Excel. Vui lòng thử lại.");
    } finally {
      setIsExporting(false);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/cang-depot?search=${search}`);
      if (res.status === 403) { setAccessDenied(true); setLoading(false); return; }
      setAccessDenied(false);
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

  const handleDelete = async (id: number) => {
    if (!confirm("Bạn có chắc muốn xóa bản ghi này?")) return;
    try {
      const res = await fetch(`/api/cang-depot/${id}`, { method: "DELETE" });
      if (res.status === 403) { setAccessDenied(true); setLoading(false); return; }
      setAccessDenied(false);
      if (res.ok) loadData();
    } catch (e) {
      console.error(e);
    }
  };

  const columns = [
    
    columnHelper.accessor("tenCang", { header: "Tên cảng", cell: (info) => <span className="font-medium text-gray-800">{info.getValue()}</span> }),
    columnHelper.accessor("loai", { header: "Loại", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("diaChi", { header: "Địa chỉ", cell: (info) => info.getValue() || "-" }),

    columnHelper.display({
      id: "actions",
      header: "Thao tác",
      cell: (info) => (
        <div className="flex items-center gap-2">
          <button onClick={() => { setEditingData(info.row.original); setIsModalOpen(true); }} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Edit2 className="w-4 h-4"/></button>
          <button onClick={() => handleDelete(info.row.original.id)} className="p-1 text-red-600 hover:bg-red-50 rounded"><Trash2 className="w-4 h-4"/></button>
        </div>
      )
    }),
  ];


  if (accessDenied) {
    return (
      <div className="pb-12 space-y-6">
        <PageHeader 
        title="Cảng/Depot" 
        breadcrumbs={[
          { label: "Danh mục", href: "#" },
          { label: "Cảng/Depot" }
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
    <div className="min-h-screen bg-gray-50 pb-12">
      <PageHeader 
        title="Cảng/Depot" 
        breadcrumbs={[
          { label: "Danh mục", href: "#" },
          { label: "Cảng/Depot" }
        ]}
      />

        

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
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
            
            <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap sm:flex-nowrap">
              <button
                type="button"
                disabled={loading || isExporting || data.length === 0}
                onClick={handleExportExcel}
                className="px-3.5 py-2 bg-white hover:bg-emerald-50 border border-emerald-600 text-emerald-700 rounded-lg flex items-center justify-center gap-1.5 font-medium shadow-sm transition text-sm cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                title="Xuất danh sách Cảng/Depot ra file Excel giống hiển thị trên web"
              >
                {isExporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                Xuất Excel
              </button>
              <CatalogExcelImportButton entity="cang-depot" onSuccess={loadData} />
              <button 
                onClick={() => { setEditingData(null); setIsModalOpen(true); }}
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

      <CangDepotFormModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={editingData}
        onSuccess={loadData}
      />
    </div>
  );
}

