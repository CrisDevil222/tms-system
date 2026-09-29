"use client";

import { useState, useEffect, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import KhachHangFormModal from "./components/KhachHangFormModal";
import { createColumnHelper } from "@tanstack/react-table";
import { usePermissions } from "@/hooks/usePermissions";
import { Plus, Edit2, Trash2, Search, Loader2 } from "lucide-react";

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
      if (res.status === 403) { setAccessDenied(true); setLoading(false); return; }
      setAccessDenied(false);
      const json = await res.json();
      if (res.status === 403) {
        alert(json.error || "Báº¡n khÃ´ng cÃ³ quyá»n xem chá»©c nÄƒng nÃ y");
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
    if (!confirm("Báº¡n cÃ³ cháº¯c muá»‘n xÃ³a báº£n ghi nÃ y?")) return;
    try {
      const res = await fetch(`/api/khach-hang/${id}`, { method: "DELETE" });
      if (res.status === 403) { setAccessDenied(true); setLoading(false); return; }
      setAccessDenied(false);
      if (res.status === 403) {
        const json = await res.json();
        alert(json.error || "Báº¡n khÃ´ng cÃ³ quyá»n thá»±c hiá»‡n thao tÃ¡c nÃ y");
        return;
      }
      if (res.ok) loadData();
    } catch (e) {
      console.error(e);
    }
  };

    const columns = useMemo(() => [
    columnHelper.accessor("maKhachHang", { header: "Tên viết tắt", cell: (info) => <span className="font-medium text-gray-800 uppercase">{info.getValue()}</span> }),
    columnHelper.accessor("tenKhachHang", { header: "Tên đầy đủ", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("maSoThue", { header: "Mã số thuế", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("diaChi", { header: "Địa chỉ ĐKKD", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("soHopDongKinhTe", { header: "Số hợp đồng", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("email", { header: "Liên hệ", cell: (info) => info.getValue() || "-" }),
    columnHelper.display({
      id: "actions",
      header: "Thao tÃ¡c",
      cell: (info) => (
        <div className="flex items-center gap-2">
          {can("khach_hang", "sua") && (
            <button onClick={() => { setEditingData(info.row.original); setIsModalOpen(true); }} className="p-1 text-blue-600 hover:bg-blue-50 rounded" title="Sá»­a"><Edit2 className="w-4 h-4"/></button>
          )}
          {can("khach_hang", "xoa") && (
            <button onClick={() => handleDelete(info.row.original.id)} className="p-1 text-red-600 hover:bg-red-50 rounded" title="XÃ³a"><Trash2 className="w-4 h-4"/></button>
          )}
        </div>
      )
    })
  ], []);

  if (accessDenied) {
    return <div className="p-6">Truy cáº­p bá»‹ tá»« chá»‘i</div>;
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Quáº£n lÃ½ KhÃ¡ch HÃ ng">
        <div className="flex items-center gap-4">
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input 
              type="text" 
              placeholder="TÃ¬m kiáº¿m..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-shadow"
            />
          </div>
          {can("khach_hang", "them") && (
            <button 
              onClick={() => { setEditingData(null); setIsModalOpen(true); }}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" /> ThÃªm má»›i
            </button>
          )}
        </div>
      </PageHeader>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <DataTable columns={columns} data={data} loading={loading} />
      </div>

      <KhachHangFormModal readOnly={isReadOnly} 
        isOpen={isModalOpen} 
        onClose={() => { setIsModalOpen(false); setEditingData(null); }} 
        initialData={editingData}
        onSuccess={() => { loadData(); setIsModalOpen(false); setEditingData(null); }}
      />
    </div>
  );
}


