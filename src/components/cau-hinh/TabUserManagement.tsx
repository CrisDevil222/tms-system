"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

import DataTable from "@/components/ui/DataTable";
import UserFormModal from "./UserFormModal";
import StatusBadge from "@/components/ui/StatusBadge";
import { createColumnHelper } from "@tanstack/react-table";
import { Search, Plus, Loader2, Edit, KeyRound, Trash2 } from "lucide-react";

const columnHelper = createColumnHelper<any>();

export default function AccountsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState<any>(null);
  const [tempPassword, setTempPassword] = useState("");
  const [userToDelete, setUserToDelete] = useState<{id: number, email: string} | null>(null);

  const { data: session } = useSession();
  const currentUser = session?.user as any;
  
  const handleDeleteUser = async (id: number, email: string) => {
    if (confirm(`Bạn có chắc muốn xóa tài khoản ${email}? Hành động này không thể hoàn tác.`)) {
      try {
        const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
        const result = await res.json();
        if (!res.ok) {
          alert(result.error || "Lỗi xóa tài khoản");
        } else {
          loadData();
        }
      } catch (error) {
        alert("Lỗi hệ thống");
      }
    }
  };


  
  const handleSubmitUser = async (formData: any) => {
    try {
      const url = editingData ? `/api/users/${editingData.id}` : '/api/users';
      const method = editingData ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await res.json();
      if (!res.ok) {
        alert(result.error || "Lỗi lưu tài khoản");
        return;
      }
      
      if (result.tempPassword) {
        setTempPassword(result.tempPassword);
      } else {
        alert("Lưu tài khoản thành công!");
      }
      
      loadData();
    } catch (error) {
      console.error(error);
      alert("Lỗi hệ thống");
    }
  };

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
      cell: (info) => {
        const user = info.row.original;
        const isSelf = currentUser?.id === user.id.toString() || currentUser?.email === user.email;
        const isAdminSystem = user.vaiTroRef?.laHeThong;
        return (
          <div className="flex items-center gap-2">
            <button 
              onClick={() => { setEditingData(user); setIsModalOpen(true); }}
              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition"
              title="Sửa"
            >
              <Edit className="w-4 h-4" />
            </button>
            {!isSelf && !isAdminSystem && (
              <button 
                onClick={() => handleDeleteUser(user.id, user.email)}
                className="p-1.5 text-red-600 hover:bg-red-50 rounded transition"
                title="Xóa"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        )
      }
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

      <UserFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} initialData={editingData} title={editingData ? 'Sửa tài khoản' : 'Tạo tài khoản mới'} onSubmit={handleSubmitUser}
      />

      {tempPassword && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-lg w-full max-w-md p-6">
            <h3 className="text-lg font-semibold text-slate-800 mb-2">Tạo tài khoản thành công!</h3>
            <p className="text-sm text-slate-600 mb-4">Mật khẩu tạm thời cho tài khoản này là:</p>
            <div className="flex items-center justify-between bg-slate-100 p-3 rounded-lg border border-slate-200 mb-4">
              <span className="font-mono text-lg font-bold text-primary-700 tracking-wider">{tempPassword}</span>
              <button 
                onClick={() => { navigator.clipboard.writeText(tempPassword); alert('Đã copy!'); }}
                className="text-primary-600 hover:text-primary-800 text-sm font-medium px-3 py-1 bg-white rounded shadow-sm border border-primary-200 transition-all active:scale-95"
              >
                Copy
              </button>
            </div>
            <p className="text-xs text-red-500 font-medium mb-6">Hãy lưu lại, mật khẩu này sẽ không hiển thị lại.</p>
            <div className="flex justify-end">
              <button onClick={() => setTempPassword("")} className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900 transition-colors">
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
