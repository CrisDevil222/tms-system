"use client";

import { useEffect, useState } from "react";
import { Save, Loader2, Info } from "lucide-react";
import FormModal from "@/components/ui/FormModal";
import Combobox from "@/components/ui/Combobox";

export default function DieuXeFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [loaiNhaXeChuyen, setLoaiNhaXeChuyen] = useState<"noi_bo" | "thue_ngoai">("noi_bo");
  const [xeId, setXeId] = useState<number | null>(null);
  const [laiXeId, setLaiXeId] = useState<number | null>(null);
  const [laiXeName, setLaiXeName] = useState<string>("");
  const [romoocId, setRomoocId] = useState<number | null>(null);
  
  const [tenNhaXeNgoai, setTenNhaXeNgoai] = useState<string>("");
  const [bienSoXeNgoai, setBienSoXeNgoai] = useState<string>("");
  const [laiXeNameNgoai, setLaiXeNameNgoai] = useState<string>("");

  const [autoFilled, setAutoFilled] = useState(false);

  useEffect(() => {
    if (initialData) {
      const isThueNgoai = initialData.loaiNhaXeChuyen === "thue_ngoai";
      setLoaiNhaXeChuyen(isThueNgoai ? "thue_ngoai" : "noi_bo");
      setXeId(initialData.xeId || null);
      setLaiXeId(initialData.laiXeId || null);
      setLaiXeName(isThueNgoai ? "" : (initialData.laiXeName || ""));
      setRomoocId(initialData.romoocId || null);
      
      setTenNhaXeNgoai(initialData.tenNhaXeNgoai || "");
      setBienSoXeNgoai(initialData.bienSoXeNgoai || "");
      setLaiXeNameNgoai(isThueNgoai ? (initialData.laiXeName || "") : "");
      
      setAutoFilled(false);
    }
  }, [initialData, isOpen]);

  // Handler khi chọn xe -> Tự động điền Tài xế & Rơ moóc
  const handleSelectXe = async (val: string | null, item: any) => {
    setXeId(val ? parseInt(val) : null);
    if (!val) return;
    
    try {
      const res = await fetch(`/api/ghep-xe-tai-xe`);
      const json = await res.json();
      if (json.data) {
        const match = json.data.find((g: any) => g.xeId === parseInt(val));
        if (match) {
           let filled = false;
           if (!laiXeId && match.taiXeId) {
             setLaiXeId(match.taiXeId);
             setLaiXeName(match.taiXe?.hoTen || "");
             filled = true;
           }
           if (!romoocId && match.romoocId) {
             setRomoocId(match.romoocId);
             filled = true;
           }
           if (filled) setAutoFilled(true);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handler khi chọn tài xế -> Tự động điền Xe & Rơ moóc
  const handleSelectTaiXe = async (val: string | null, item: any) => {
    setLaiXeId(val ? parseInt(val) : null);
    setLaiXeName(item ? item.hoTen : "");
    if (!val) return;
    
    try {
      const res = await fetch(`/api/ghep-xe-tai-xe`);
      const json = await res.json();
      if (json.data) {
        const match = json.data.find((g: any) => g.taiXeId === parseInt(val));
        if (match) {
           let filled = false;
           if (!xeId && match.xeId) {
             setXeId(match.xeId);
             filled = true;
           }
           if (!romoocId && match.romoocId) {
             setRomoocId(match.romoocId);
             filled = true;
           }
           if (filled) setAutoFilled(true);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (!isOpen || !initialData) return null;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setIsSubmitting(true);
    try {
      const isGaned = (loaiNhaXeChuyen === "noi_bo" && (xeId || laiXeId || romoocId)) || 
                      (loaiNhaXeChuyen === "thue_ngoai" && (tenNhaXeNgoai.trim() || bienSoXeNgoai.trim() || laiXeNameNgoai.trim()));
                      
      const res = await fetch(`/api/lo-hang/${initialData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loaiNhaXeChuyen,
          xeId: loaiNhaXeChuyen === "noi_bo" ? xeId : null,
          laiXeId: loaiNhaXeChuyen === "noi_bo" ? laiXeId : null,
          laiXeName: loaiNhaXeChuyen === "noi_bo" ? (laiXeName || null) : (laiXeNameNgoai.trim() || null),
          romoocId: loaiNhaXeChuyen === "noi_bo" ? romoocId : null,
          tenNhaXeNgoai: loaiNhaXeChuyen === "thue_ngoai" ? (tenNhaXeNgoai.trim() || null) : null,
          bienSoXeNgoai: loaiNhaXeChuyen === "thue_ngoai" ? (bienSoXeNgoai.trim() || null) : null,
          trangThai: isGaned ? "da_gan_xe" : "chua_gan_xe",
          lichSuGhiChu: "Đã cập nhật gán xe qua Điều xe"
        })
      });
      
      if (res.ok) {
        onSuccess();
        onClose();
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
      title={initialData.trangThai !== "chua_gan_xe" ? `Sửa gán xe cho Lô hàng: ${initialData.maLo}` : `Gán xe cho Lô hàng: ${initialData.maLo}`}
    >
        <div className="p-6">
          <form id="dieu-xe-form" onSubmit={onSubmit} className="space-y-4 relative z-[60]">
            
            <div className="flex gap-4 mb-4">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  checked={loaiNhaXeChuyen === "noi_bo"}
                  onChange={() => setLoaiNhaXeChuyen("noi_bo")}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium">Nhà xe nội bộ (VTHL)</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  checked={loaiNhaXeChuyen === "thue_ngoai"}
                  onChange={() => setLoaiNhaXeChuyen("thue_ngoai")}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium">Thuê ngoài</span>
              </label>
            </div>

            {loaiNhaXeChuyen === "noi_bo" ? (
              <>
                {autoFilled && (
                  <div className="flex items-center gap-2 p-3 bg-blue-50 text-blue-700 rounded-lg text-sm mb-2">
                    <Info className="w-4 h-4" />
                    Đã tự động điền theo ghép mặc định - có thể đổi lại nếu cần
                  </div>
                )}

                <div className="relative z-[65]">
                  <label className="block text-sm font-medium mb-1">Xe</label>
                  <Combobox 
                    value={xeId?.toString() || ""}
                    onChange={handleSelectXe}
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
                  <label className="block text-sm font-medium mb-1">Tài xế</label>
                  <Combobox 
                    value={laiXeId?.toString() || ""}
                    onChange={handleSelectTaiXe}
                    onSearch={async (term) => {
                      const res = await fetch(`/api/tai-xe?search=${term}`);
                      const json = await res.json();
                      return json.data || [];
                    }}
                    renderItem={(item) => `${item.hoTen} - ${item.soDienThoai}`}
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
                    placeholder="Tìm biển số Rơ-mooc..."
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1">Tên nhà xe ngoài</label>
                  <input
                    type="text"
                    value={tenNhaXeNgoai}
                    onChange={(e) => setTenNhaXeNgoai(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Nhập tên nhà xe ngoài..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Biển số xe (BKS)</label>
                  <input
                    type="text"
                    value={bienSoXeNgoai}
                    onChange={(e) => setBienSoXeNgoai(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Nhập biển số xe..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tên lái xe</label>
                  <input
                    type="text"
                    value={laiXeNameNgoai}
                    onChange={(e) => setLaiXeNameNgoai(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Nhập tên lái xe..."
                  />
                </div>
              </>
            )}

          </form>
        </div>

        <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl relative z-[50]">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white"
          >
            Hủy
          </button>
          <button 
            type="submit" 
            form="dieu-xe-form"
            disabled={isSubmitting}
            className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
            {isSubmitting ? "Đang lưu..." : "Xác nhận gán"}
          </button>
        </div>
    </FormModal>
  );
}