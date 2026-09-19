"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  loaiKho: z.string().optional().nullable().or(z.literal('')),
  loaiVatTu: z.string().optional().nullable().or(z.literal('')),
  maVatTu: z.string().min(1, "Không được để trống"),
  tenVatTu: z.string().min(1, "Không được để trống"),
  donViTinh: z.string().optional().nullable().or(z.literal('')),
  nhaCungCap: z.string().optional().nullable().or(z.literal('')),
  xuatXu: z.string().optional().nullable().or(z.literal('')),
  soLuongTon: z.coerce.number().optional().nullable(),
  ghiChu: z.string().optional().nullable().or(z.literal(''))
});

export default function VatTuPhuTungFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset, control, watch, setValue } = useForm<any>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (initialData) {
      reset({
        loaiKho: initialData?.loaiKho ? (typeof initialData.loaiKho === 'string' && initialData.loaiKho.includes('T') ? initialData.loaiKho.split('T')[0] : initialData.loaiKho) : "",
      loaiVatTu: initialData?.loaiVatTu ? (typeof initialData.loaiVatTu === 'string' && initialData.loaiVatTu.includes('T') ? initialData.loaiVatTu.split('T')[0] : initialData.loaiVatTu) : "",
      maVatTu: initialData?.maVatTu ? (typeof initialData.maVatTu === 'string' && initialData.maVatTu.includes('T') ? initialData.maVatTu.split('T')[0] : initialData.maVatTu) : "",
      tenVatTu: initialData?.tenVatTu ? (typeof initialData.tenVatTu === 'string' && initialData.tenVatTu.includes('T') ? initialData.tenVatTu.split('T')[0] : initialData.tenVatTu) : "",
      donViTinh: initialData?.donViTinh ? (typeof initialData.donViTinh === 'string' && initialData.donViTinh.includes('T') ? initialData.donViTinh.split('T')[0] : initialData.donViTinh) : "",
      nhaCungCap: initialData?.nhaCungCap ? (typeof initialData.nhaCungCap === 'string' && initialData.nhaCungCap.includes('T') ? initialData.nhaCungCap.split('T')[0] : initialData.nhaCungCap) : "",
      xuatXu: initialData?.xuatXu ? (typeof initialData.xuatXu === 'string' && initialData.xuatXu.includes('T') ? initialData.xuatXu.split('T')[0] : initialData.xuatXu) : "",
      soLuongTon: initialData?.soLuongTon ? (typeof initialData.soLuongTon === 'string' && initialData.soLuongTon.includes('T') ? initialData.soLuongTon.split('T')[0] : initialData.soLuongTon) : "",
      ghiChu: initialData?.ghiChu ? (typeof initialData.ghiChu === 'string' && initialData.ghiChu.includes('T') ? initialData.ghiChu.split('T')[0] : initialData.ghiChu) : ""
      });
    } else {
      reset();
    }
  }, [initialData, reset]);

  if (!isOpen) return null;

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      
      
      const url = initialData ? `/api/vat-tu-phu-tung/${initialData.id}` : `/api/vat-tu-phu-tung`;
      const method = initialData ? "PATCH" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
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
      title={initialData ? "Cập nhật vật tư & phụ tùng" : "Thêm vật tư & phụ tùng mới"}
    >
      <div className="p-6">
        <form id="vat-tu-phu-tung-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
    <div>
      <label className="block text-sm font-medium mb-1">Loại kho</label>
      <input type="text" step="" {...register("loaiKho")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.loaiKho && <span className="text-red-500 text-xs">{String(errors.loaiKho.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Loại vật tư</label>
      <input type="text" step="" {...register("loaiVatTu")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.loaiVatTu && <span className="text-red-500 text-xs">{String(errors.loaiVatTu.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Mã vật tư *</label>
      <input type="text" step="" {...register("maVatTu")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.maVatTu && <span className="text-red-500 text-xs">{String(errors.maVatTu.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Tên vật tư *</label>
      <input type="text" step="" {...register("tenVatTu")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.tenVatTu && <span className="text-red-500 text-xs">{String(errors.tenVatTu.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Đơn vị tính</label>
      <input type="text" step="" {...register("donViTinh")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.donViTinh && <span className="text-red-500 text-xs">{String(errors.donViTinh.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Nhà cung cấp</label>
      <input type="text" step="" {...register("nhaCungCap")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.nhaCungCap && <span className="text-red-500 text-xs">{String(errors.nhaCungCap.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Xuất xứ</label>
      <input type="text" step="" {...register("xuatXu")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.xuatXu && <span className="text-red-500 text-xs">{String(errors.xuatXu.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Số lượng tồn</label>
      <input type="number" step="any" {...register("soLuongTon")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.soLuongTon && <span className="text-red-500 text-xs">{String(errors.soLuongTon.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Ghi chú</label>
      <input type="text" step="" {...register("ghiChu")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.ghiChu && <span className="text-red-500 text-xs">{String(errors.ghiChu.message)}</span>}
    </div>
          </div>
        </form>
      </div>

      <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">Hủy</button>
        <button type="submit" form="vat-tu-phu-tung-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}

