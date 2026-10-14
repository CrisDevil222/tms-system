"use client";
import { useState, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import { Plus } from "lucide-react";
import GhepXeTable from "./components/GhepXeTable";
import GhepXeFormModal from "./components/GhepXeFormModal";

export default function GhepXePage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ghep-xe-tai-xe");
      const json = await res.json();
      if (json.data) setData(json.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Ghép Xe - Tài Xế">
        <button 
          onClick={() => { setEditingRow(null); setIsModalOpen(true); }}
          className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm transition"
        >
          <Plus className="w-5 h-5 mr-2" />
          Thêm mới
        </button>
      </PageHeader>
      
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-slate-50/50">
          <p className="text-sm text-slate-600">
            Màn hình điều hành cấu hình mặc định ghép xe, tài xế và rơ-moóc trước khi gán cho chuyến hàng.
          </p>
        </div>
        <GhepXeTable 
          data={data} 
          loading={loading} 
          onEdit={(row) => { setEditingRow(row); setIsModalOpen(true); }}
          onRefresh={fetchData}
        />
      </div>

      {isModalOpen && (
        <GhepXeFormModal 
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          initialData={editingRow}
          onSuccess={fetchData}
        />
      )}
    </div>
  );
}
