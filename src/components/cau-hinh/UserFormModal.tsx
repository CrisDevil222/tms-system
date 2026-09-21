"use client";
import { useState, useEffect } from "react";
import FormModal from "@/components/ui/FormModal";

type UserFormModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<void>;
  initialData?: any | null;
  title: string;
};

export default function UserFormModal({ isOpen, onClose, onSubmit, initialData, title }: UserFormModalProps) {
  const [formData, setFormData] = useState({
    email: "",
    hoTen: "",
    vaiTroId: "",
    matKhau: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [vaiTros, setVaiTros] = useState<any[]>([]);

  useEffect(() => {
    fetch('/api/vai-tro').then(res => res.json()).then(data => {
      setVaiTros(data || []);
      // Nếu là thêm mới, mặc định chọn vai trò không phải hệ thống đầu tiên
      if (!initialData && data && data.length > 0) {
        const nonAdmin = data.find((v: any) => !v.laHeThong);
        setFormData(prev => ({ ...prev, vaiTroId: (nonAdmin ? nonAdmin.id : data[0].id).toString() }));
      }
    });
  }, [initialData]);

  useEffect(() => {
    if (initialData) {
      setFormData({
        email: initialData.email || "",
        hoTen: initialData.hoTen || "",
        vaiTroId: initialData.vaiTroId?.toString() || "",
        matKhau: ""
      });
    } else {
      setFormData({
        email: "",
        hoTen: "",
        vaiTroId: vaiTros.find(v => !v.laHeThong)?.id?.toString() || "",
        matKhau: ""
      });
    }
  }, [initialData, isOpen, vaiTros]);

  
  const generateRandomPassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let pwd = "";
    for (let i = 0; i < 10; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData({ ...formData, matKhau: pwd });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit({ ...formData, vaiTroId: formData.vaiTroId ? parseInt(formData.vaiTroId) : null });
      onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Họ và tên *</label>
          <input
            type="text"
            required
            value={formData.hoTen}
            onChange={(e) => setFormData({ ...formData, hoTen: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Email (để đăng nhập) *</label>
          <input
            type="email"
            required
            disabled={!!initialData}
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-slate-50 disabled:text-slate-500"
          />
        </div>
        
        {!initialData && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu (Không bắt buộc)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={formData.matKhau || ""}
                onChange={(e) => setFormData({ ...formData, matKhau: e.target.value })}
                placeholder="Để trống hệ thống sẽ tự sinh"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
              <button
                type="button"
                onClick={generateRandomPassword}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-lg border border-slate-300 whitespace-nowrap transition-colors"
              >
                Sinh ngẫu nhiên
              </button>
            </div>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Vai trò phân quyền</label>
          <select
            value={formData.vaiTroId}
            onChange={(e) => setFormData({ ...formData, vaiTroId: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
          >
            {vaiTros.map(v => (
              <option key={v.id} value={v.id.toString()}>{v.tenVaiTro} {v.laHeThong ? "(Admin)" : ""}</option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors"
          >
            {isSubmitting ? "Đang lưu..." : "Lưu tài khoản"}
          </button>
        </div>
      </form>
    </FormModal>
  );
}
