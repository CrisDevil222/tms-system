"use client";

import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";
import Combobox from "@/components/ui/Combobox";

export default function DieuXeFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [xeId, setXeId] = useState<number | null>(null);
  const [laiXeId, setLaiXeId] = useState<number | null>(null);
  const [laiXeName, setLaiXeName] = useState<string>("");
  const [romoocId, setRomoocId] = useState<number | null>(null);

  useEffect(() => {
    if (initialData) {
      setXeId(initialData.xeId || null);
      setLaiXeId(initialData.laiXeId || null);
      setLaiXeName(initialData.laiXeName || "");
      setRomoocId(initialData.romoocId || null);
    }
  }, [initialData, isOpen]);

  if (!isOpen || !initialData) return null;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!xeId || !laiXeId) {
      alert("Vui lòng chọn ít nhất Xe và Tài xế!");
      return;
    }
    
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/lo-hang/${initialData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          xeId,
          laiXeId,
          laiXeName,
          romoocId,
          trangThai: "da_gan_xe",
          ghiChu: "Đã gán xe qua Điều xe"
        })
      });
      
      if (res.ok) {
        onSuccess();
        onClose();
        // Here normally we could use toast, using alert as fallback
      } else {
        const err = await res.json();
        alert(err.error || "Có lỗi xảy ra");
      }
    } catch (e) {
      alert("Lỗi kết nối");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormModal 
      isOpen={isOpen} 
      onClose={onClose} 
      title={`Gán xe cho Lô hàng: ${initialData.maLo}`}
    >
        <div className="p-6">
          <form id="dieu-xe-form" onSubmit={onSubmit} className="space-y-4 relative z-[60]">
            
            <div className="relative z-[65]">
              <label className="block text-sm font-medium mb-1">Xe *</label>
              <Combobox 
                value={xeId?.toString() || ""}
                onChange={(val) => setXeId(val ? parseInt(val) : null)}
                onSearch={async (term) => {
                  const res = await fetch(`/api/xe?search=${term}`);
                  const json = await res.json();
                  return json.data || [];
                }}
                renderItem={(item) => `${item.bienSoXe} (${item.loaiXe || 'Chưa rõ'})`}
                keyExtractor={(item) => item.id.toString()}
                placeholder="Tìm biển số xe..."
              />
            </div>
            
            <div className="relative z-[64]">
              <label className="block text-sm font-medium mb-1">Tài xế *</label>
              <Combobox 
                value={laiXeId?.toString() || ""}
                onChange={(val, item) => {
                  setLaiXeId(val ? parseInt(val) : null);
                  setLaiXeName(item ? item.hoTen : "");
                }}
                onSearch={async (term) => {
                  const res = await fetch(`/api/tai-xe?search=${term}`);
                  const json = await res.json();
                  return json.data || [];
                }}
                renderItem={(item) => `${item.hoTen} (${item.soDienThoai || 'No phone'})`}
                keyExtractor={(item) => item.id.toString()}
                placeholder="Tìm tài xế..."
              />
            </div>

            <div className="relative z-[63]">
              <label className="block text-sm font-medium mb-1">Rơ-mooc</label>
              <Combobox 
                value={romoocId?.toString() || ""}
                onChange={(val) => setRomoocId(val ? parseInt(val) : null)}
                onSearch={async (term) => {
                  const res = await fetch(`/api/ro-mooc?search=${term}`);
                  const json = await res.json();
                  return json.data || [];
                }}
                renderItem={(item) => `${item.bienSoRoMooc} (${item.loaiRoMooc || 'Chưa rõ'})`}
                keyExtractor={(item) => item.id.toString()}
                placeholder="Tìm rơ-mooc..."
              />
            </div>
  
          </form>
        </div>

        <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl z-[50] sticky bottom-0 z-10">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">Hủy</button>
          <button type="submit" form="dieu-xe-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
            {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
            {isSubmitting ? "Đang lưu..." : "Xác nhận gán"}
          </button>
        </div>
    </FormModal>
  );
}

