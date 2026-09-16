"use client";

import { useState, useEffect } from "react";

import DataTable from "@/components/ui/DataTable";
import UserFormModal from "./UserFormModal";
import StatusBadge from "@/components/ui/StatusBadge";
import { createColumnHelper } from "@tanstack/react-table";
import { Search, Plus, Loader2, Edit, KeyRound } from "lucide-react";

const columnHelper = createColumnHelper<any>();

export default function AccountsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users?search=${search}`);
      if (res.status === 403) {
        alert("Bạn không có quyền truy cập");
        return;
      }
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
    columnHelper.accessor("email", { header: "Email", cell: (info) => <span className="font-medium text-slate-800">{info.getValue()}</span> }),
    columnHelper.accessor("hoTen", { header: "Họ Tên" }),
    columnHelper.accessor("vaiTro", { 
      header: "Vai trò", 
      cell: (info) => {
        const val = info.getValue() as string;
        const tenVaiTro = info.row.original.vaiTroRef?.tenVaiTro || (val === 'admin' ? 'Admin' : 'Nhân viên');
        return <span className={`px-2 py-1 text-xs font-semibold rounded-full ${val === 'admin' || tenVaiTro === 'Admin' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-700'}`}>
          {tenVaiTro}
        </span>;
      }
    }),
    columnHelper.accessor("trangThai", { 
      header: "Trạng thái", 
      cell: (info) => {
        const val = info.getValue() as string;
        return <StatusBadge status={val === 'hoat_dong' ? 'success' : 'danger'} label={val === 'hoat_dong' ? 'Hoạt động' : 'Khóa'} />;
      }
    }),
    columnHelper.display({
      id: "actions",
      header: "Thao tác",
      cell: (info) => (
        <div className="flex items-center gap-2">
          <button 
            onClick={() => { setEditingData(info.row.original); setIsModalOpen(true); }}
            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition"
            title="Sửa"
          >
            <Edit className="w-4 h-4" />
          </button>
        </div>
      )
    })
  ];return (
    <div className="min-h-screen bg-slate-50 pb-12">
      

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Tìm email, họ tên..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition text-sm"
              />
            </div>
            
            <button 
              onClick={() => { setEditingData(null); setIsModalOpen(true); }}
              className="w-full sm:w-auto px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg flex items-center justify-center font-medium shadow-sm transition"
            >
              <Plus className="w-5 h-5 mr-2" />
              Thêm tài khoản
            </button>
          </div>

          <div className="p-0">
            {loading ? (
              <div className="py-12 flex justify-center text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : (
              <DataTable columns={columns} data={data} />
            )}
          </div>
        </div>
      </div>

      <UserFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} initialData={editingData} title={editingData ? 'Sửa tài khoản' : 'Tạo tài khoản mới'} onSubmit={loadData}
      />
    </div>
  );
}
