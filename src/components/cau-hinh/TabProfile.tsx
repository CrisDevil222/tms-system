"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";

export default function TabProfile() {
  const { data: session, update } = useSession();
  const [hoTen, setHoTen] = useState(session?.user?.name || "");
  const [isSaving, setIsSaving] = useState(false);
  
  const [pwd, setPwd] = useState({ current: "", new: "", confirm: "" });
  const [pwdMsg, setPwdMsg] = useState("");

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hoTen })
      });
      if (res.ok) {
        alert("Cập nhật thông tin thành công!");
        await update(); // refresh session data
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || "Có lỗi xảy ra khi cập nhật!");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwd.new.length < 8) return setPwdMsg("Mật khẩu mới tối thiểu 8 ký tự!");
    if (pwd.new !== pwd.confirm) return setPwdMsg("Xác nhận mật khẩu không khớp!");

    setIsSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: pwd.current, newPassword: pwd.new })
      });
      
      const data = await res.json();
      if (res.ok) {
        alert("Đổi mật khẩu thành công!");
        setPwd({ current: "", new: "", confirm: "" });
        setPwdMsg("");
      } else {
        setPwdMsg(data.error || "Có lỗi xảy ra!");
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Thông tin cá nhân</h3>
        <form onSubmit={handleUpdateProfile} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
            <input type="text" value={session?.user?.email || ""} disabled className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50 text-slate-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Họ và tên</label>
            <input type="text" required value={hoTen} onChange={e => setHoTen(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary" />
          </div>
          <button type="submit" disabled={isSaving} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90">
            Lưu thay đổi
          </button>
        </form>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Đổi mật khẩu</h3>
        {pwdMsg && <div className="mb-4 text-red-600 text-sm">{pwdMsg}</div>}
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu hiện tại</label>
            <input type="password" required value={pwd.current} onChange={e => setPwd({ ...pwd, current: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu mới (tối thiểu 8 ký tự)</label>
            <input type="password" required minLength={8} value={pwd.new} onChange={e => setPwd({ ...pwd, new: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Xác nhận mật khẩu mới</label>
            <input type="password" required minLength={8} value={pwd.confirm} onChange={e => setPwd({ ...pwd, confirm: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary" />
          </div>
          <button type="submit" disabled={isSaving} className="px-4 py-2 bg-slate-800 text-white rounded-lg hover:bg-slate-700">
            Cập nhật mật khẩu
          </button>
        </form>
      </div>
    </div>
  );
}
