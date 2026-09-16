"use client";
import { useState, useEffect } from "react";

export default function TabCompanyInfo() {
  const [data, setData] = useState<any>({});
  const [isSaving, setIsSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/company-info")
      .then(res => res.json())
      .then(d => {
        setData(d || {});
        setLoading(false);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/company-info", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      if (res.ok) alert("Cập nhật thông tin công ty thành công!");
    } finally {
      setIsSaving(false);
    }
  };

  if (loading) return <div>Đang tải...</div>;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 max-w-2xl">
      <h3 className="text-lg font-semibold text-slate-800 mb-4">Thông tin công ty</h3>
      <p className="text-sm text-slate-500 mb-6">Các thông tin này sẽ được dùng làm biến tự động (Placeholder) trên Mẫu in chứng từ.</p>
      
      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tên công ty <span className="text-xs text-slate-400 font-normal">{"{{thongTinCongTy.tenCongTy}}"}</span></label>
          <input type="text" value={data.tenCongTy || ""} onChange={e => setData({...data, tenCongTy: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Mã số thuế <span className="text-xs text-slate-400 font-normal">{"{{thongTinCongTy.maSoThue}}"}</span></label>
          <input type="text" value={data.maSoThue || ""} onChange={e => setData({...data, maSoThue: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Địa chỉ <span className="text-xs text-slate-400 font-normal">{"{{thongTinCongTy.diaChi}}"}</span></label>
          <textarea rows={2} value={data.diaChi || ""} onChange={e => setData({...data, diaChi: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại <span className="text-xs text-slate-400 font-normal">{"{{thongTinCongTy.soDienThoai}}"}</span></label>
            <input type="text" value={data.soDienThoai || ""} onChange={e => setData({...data, soDienThoai: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email <span className="text-xs text-slate-400 font-normal">{"{{thongTinCongTy.email}}"}</span></label>
            <input type="text" value={data.email || ""} onChange={e => setData({...data, email: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Logo URL <span className="text-xs text-slate-400 font-normal">{"{{thongTinCongTy.logoUrl}}"}</span></label>
          <input type="text" placeholder="https://..." value={data.logoUrl || ""} onChange={e => setData({...data, logoUrl: e.target.value})} className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary" />
        </div>
        <button type="submit" disabled={isSaving} className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 mt-2">
          Lưu cấu hình
        </button>
      </form>
    </div>
  );
}
