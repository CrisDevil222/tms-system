"use client";
import React, { useState, useEffect } from "react";
import { Loader2, Plus, Save } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

interface VaiTro {
  id: number;
  tenVaiTro: string;
  moTa: string | null;
  laHeThong: boolean;
}

interface ChucNang {
  id: number;
  maChucNang: string;
  tenChucNang: string;
  nhom: string;
  thuTu: number;
}

interface PhanQuyen {
  id: number;
  vaiTroId: number;
  chucNangId: number;
  xem: boolean;
  them: boolean;
  sua: boolean;
  xoa: boolean;
  inAn: boolean;
  xuatDuLieu: boolean;
  toanQuyen: boolean;
}

export default function TabPhanQuyen() {
  const [vaiTros, setVaiTros] = useState<VaiTro[]>([]);
  const [chucNangs, setChucNangs] = useState<ChucNang[]>([]);
  const [phanQuyens, setPhanQuyens] = useState<PhanQuyen[]>([]);
  
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{msg: string, type: 'success'|'error'} | null>(null);

  // Modal thêm vai trò
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [isCreatingRole, setIsCreatingRole] = useState(false);

  useEffect(() => {
    fetchInitData();
  }, []);

  useEffect(() => {
    if (selectedRoleId) {
      fetchPhanQuyen(selectedRoleId);
    } else {
      setPhanQuyens([]);
    }
  }, [selectedRoleId]);

  const fetchInitData = async () => {
    setLoading(true);
    try {
      const [resVT, resCN] = await Promise.all([
        fetch('/api/vai-tro'),
        fetch('/api/chuc-nang')
      ]);
      if (!resVT.ok || !resCN.ok) throw new Error("Lỗi API tải dữ liệu ban đầu");
      const dataVT: VaiTro[] = await resVT.json();
      const dataCN: ChucNang[] = await resCN.json();
      
      setVaiTros(dataVT);
      setChucNangs(dataCN);

      if (dataVT.length > 0) {
        // Mặc định chọn vai trò không phải Admin đầu tiên
        const nonAdmin = dataVT.find(v => !v.laHeThong);
        setSelectedRoleId(nonAdmin ? nonAdmin.id : dataVT[0].id);
      }
    } catch (error) {
      console.error("Fetch init data error:", error);
      setInitError("Không thể tải cấu hình phân quyền. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  const fetchPhanQuyen = async (vaiTroId: number) => {
    try {
      const res = await fetch(`/api/phan-quyen?vaiTroId=${vaiTroId}`);
      const data = await res.json();
      setPhanQuyens(data);
    } catch (error) {
      console.error("Fetch phan quyen error:", error);
    }
  };

  const showToast = (msg: string, type: 'success'|'error') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    setIsCreatingRole(true);
    try {
      const res = await fetch('/api/vai-tro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tenVaiTro: newRoleName, moTa: newRoleDesc })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setVaiTros([...vaiTros, data]);
      setSelectedRoleId(data.id);
      setIsModalOpen(false);
      setNewRoleName("");
      setNewRoleDesc("");
      showToast("Tạo vai trò thành công", "success");
    } catch (error: any) {
      showToast(error.message || "Lỗi tạo vai trò", "error");
    } finally {
      setIsCreatingRole(false);
    }
  };

  const selectedRole = vaiTros.find(v => v.id === selectedRoleId);
  const isReadOnly = selectedRole?.laHeThong === true;

  const handleCheckboxChange = (chucNangId: number, field: keyof PhanQuyen, checked: boolean) => {
    if (isReadOnly) return;

    setPhanQuyens(prev => {
      return prev.map(pq => {
        if (pq.chucNangId !== chucNangId) return pq;

        let newPq = { ...pq, [field]: checked };

        // Logic check All
        if (field === 'toanQuyen') {
          newPq.xem = checked;
          newPq.them = checked;
          newPq.sua = checked;
          newPq.xoa = checked;
          newPq.inAn = checked;
          newPq.xuatDuLieu = checked;
        } else {
          // If any field is false, toanQuyen becomes false
          if (!checked) {
            newPq.toanQuyen = false;
          } else {
            // Check if all other 6 fields are true
            if (newPq.xem && newPq.them && newPq.sua && newPq.xoa && newPq.inAn && newPq.xuatDuLieu) {
              newPq.toanQuyen = true;
            }
          }
        }
        return newPq;
      });
    });
  };

  const handleSave = async () => {
    if (!selectedRoleId || isReadOnly) return;
    setSaving(true);
    try {
      const res = await fetch('/api/phan-quyen', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(phanQuyens)
      });
      if (!res.ok) throw new Error("Lưu thất bại");
      showToast("Lưu phân quyền thành công!", "success");
    } catch (error: any) {
      showToast(error.message || "Lỗi hệ thống", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-primary-600 w-8 h-8" /></div>;
  }

  if (initError) {
    return <div className="p-8 text-center text-red-500 font-medium">{initError}</div>;
  }

  // Nhóm chức năng theo nhom
  const groups = Array.from(new Set(chucNangs.map(c => c.nhom)));

  return (
    <div className="space-y-6">
      {/* Header chọn vai trò */}
      <div className="flex justify-between items-end bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="w-64">
          <label className="block text-sm font-medium text-slate-700 mb-1">Chọn Vai trò để cấu hình</label>
          <select 
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            value={selectedRoleId || ''}
            onChange={(e) => setSelectedRoleId(Number(e.target.value))}
          >
            {vaiTros.map(v => (
              <option key={v.id} value={v.id}>{v.tenVaiTro} {v.laHeThong ? '(Hệ thống)' : ''}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg font-medium transition"
        >
          <Plus className="w-4 h-4" /> Tạo vai trò mới
        </button>
      </div>

      {isReadOnly && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl text-sm font-medium">
          ⚠️ Đây là Vai trò Hệ thống. Bạn không thể chỉnh sửa phân quyền của vai trò này.
        </div>
      )}

      {/* Ma trận phân quyền */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-sm font-semibold text-slate-600">
                <th className="p-4 w-64 border-r border-slate-200">Chức năng</th>
                <th className="p-4 text-center">Xem</th>
                <th className="p-4 text-center">Thêm</th>
                <th className="p-4 text-center">Sửa</th>
                <th className="p-4 text-center">Xóa</th>
                <th className="p-4 text-center">In ấn</th>
                <th className="p-4 text-center">Xuất DL</th>
                <th className="p-4 text-center border-l border-slate-200 bg-slate-100">Toàn quyền</th>
              </tr>
            </thead>
            <tbody>
              {groups.map(group => (
                <React.Fragment key={group}>
                  <tr className="bg-slate-100 border-b border-slate-200">
                    <td colSpan={8} className="p-3 font-semibold text-slate-800 text-sm">
                      {group}
                    </td>
                  </tr>
                  {chucNangs.filter(c => c.nhom === group).map(cn => {
                    const pq = phanQuyens.find(p => p.chucNangId === cn.id) || {} as PhanQuyen;
                    return (
                      <tr key={cn.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                        <td className="p-4 text-sm font-medium text-slate-700 border-r border-slate-200">{cn.tenChucNang}</td>
                        {['xem', 'them', 'sua', 'xoa', 'inAn', 'xuatDuLieu'].map((field) => (
                          <td key={field} className="p-4 text-center">
                            <input 
                              type="checkbox" 
                              className="w-5 h-5 text-primary-600 rounded border-slate-300 focus:ring-primary-500 disabled:opacity-50"
                              checked={!!(pq as any)[field]}
                              onChange={(e) => handleCheckboxChange(cn.id, field as keyof PhanQuyen, e.target.checked)}
                              disabled={isReadOnly}
                            />
                          </td>
                        ))}
                        <td className="p-4 text-center border-l border-slate-200 bg-slate-50">
                          <input 
                            type="checkbox" 
                            className="w-5 h-5 text-primary-600 rounded border-slate-300 focus:ring-primary-500 disabled:opacity-50"
                            checked={!!pq.toanQuyen}
                            onChange={(e) => handleCheckboxChange(cn.id, 'toanQuyen', e.target.checked)}
                            disabled={isReadOnly}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
        
        {/* Footer actions */}
        {!isReadOnly && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
            <div className="text-sm">
              {toast && (
                <span className={`font-medium ${toast.type === 'success' ? 'text-green-600' : 'text-red-600'}`}>
                  {toast.msg}
                </span>
              )}
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 rounded-lg font-medium transition disabled:opacity-70 shadow-sm shadow-primary-600/20"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Lưu thay đổi
            </button>
          </div>
        )}
      </div>

      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Tạo Vai trò mới"
      >
        <form onSubmit={handleCreateRole} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tên vai trò *</label>
            <input
              type="text"
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
              placeholder="VD: Kế toán, Nhân sự..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mô tả</label>
            <textarea
              className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
              value={newRoleDesc}
              onChange={(e) => setNewRoleDesc(e.target.value)}
              placeholder="Mô tả chức trách của vai trò này"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={isCreatingRole} className="px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors">
              {isCreatingRole ? "Đang tạo..." : "Tạo mới"}
            </button>
          </div>
        </form>
      </FormModal>
    </div>
  );
}
