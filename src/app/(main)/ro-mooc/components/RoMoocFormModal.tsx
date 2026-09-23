"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Save, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  loaiPhuongTien: z.string().optional(),
  bienSoRoMooc: z.string().min(1, "Biển số không được trống"),
  loaiRoMooc: z.string().optional(),
  soKhung: z.string().optional(),
  nhanHieu: z.string().optional(),
  thoiHanDangKiem: z.string().optional().transform(v => v ? new Date(v).toISOString() : null),
  trongTai: z.coerce.number().optional(),
  trangThai: z.string().default("hoat_dong"),
  ghiChu: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function RoMoocFormModal({ 
  isOpen, 
  onClose, 
  initialData, 
  onSuccess 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  initialData: any; 
  onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: {
      loaiPhuongTien: "", bienSoRoMooc: "", loaiRoMooc: "", soKhung: "", nhanHieu: "", thoiHanDangKiem: "", trongTai: undefined, trangThai: "hoat_dong", ghiChu: "",
    }
  });

  useEffect(() => {
    if (initialData) {
      reset({
        loaiPhuongTien: initialData.loaiPhuongTien || "",
        bienSoRoMooc: initialData.bienSoRoMooc, 
        loaiRoMooc: initialData.loaiRoMooc || "", 
        soKhung: initialData.soKhung || "",
        nhanHieu: initialData.nhanHieu || "",
        thoiHanDangKiem: initialData.thoiHanDangKiem ? new Date(initialData.thoiHanDangKiem).toISOString().split('T')[0] : "",
        trongTai: initialData.trongTai, 
        trangThai: initialData.trangThai || "hoat_dong", 
        ghiChu: initialData.ghiChu || "",
      });
    } else {
      reset({
        loaiPhuongTien: "", bienSoRoMooc: "", loaiRoMooc: "", soKhung: "", nhanHieu: "", thoiHanDangKiem: "", trongTai: undefined, trangThai: "hoat_dong", ghiChu: "",
      });
    }
  }, [initialData, reset]);

  if (!isOpen) return null;

  const onSubmit: any = async (data: any) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/ro-mooc/${initialData.id}` : `/api/ro-mooc`;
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
      title={initialData ? "Sửa thông tin Rơ-mooc" : "Thêm Rơ-mooc mới"}
      width="md"
    >
      <div className="p-6 overflow-y-auto">
        <form id="romooc-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Loại phương tiện</label>
        <select {...register("loaiPhuongTien")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
          <option value="">Chọn loại</option>
          <option value="xe_dau_keo">Xe đầu kéo</option>
          <option value="xe_tai">Xe tải</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Biển số Rơ-mooc *</label>
        <input {...register("bienSoRoMooc")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
        {errors.bienSoRoMooc && <span className="text-red-500 text-xs">{String(errors.bienSoRoMooc.message)}</span>}
      </div>
    </div>
    
    <div>
      <label className="block text-sm font-medium mb-1">Loại rơ-mooc (Mô tả thêm)</label>
      <input {...register("loaiRoMooc")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
    </div>

    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Số khung</label>
        <input {...register("soKhung")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Trọng tải (tấn)</label>
        <input type="number" step="0.1" {...register("trongTai")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      </div>
    </div>
    
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Nhãn hiệu</label>
        <input {...register("nhanHieu")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Thời hạn đăng kiểm</label>
        <input type="date" {...register("thoiHanDangKiem")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white" />
      </div>
    </div>

    <div>
      <label className="block text-sm font-medium mb-1">Trạng thái</label>
      <select {...register("trangThai")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
        <option value="hoat_dong">Hoạt động</option>
        <option value="sua_chua">Sửa chữa</option>
        <option value="ngung_hoat_dong">Ngưng hoạt động</option>
      </select>
    </div>
    
    <div>
      <label className="block text-sm font-medium mb-1">Ghi chú</label>
      <textarea {...register("ghiChu")} rows={2} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 resize-none"></textarea>
    </div>
  
        </form>
      </div>

      <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
        <button 
          type="button" 
          onClick={onClose} 
          className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white"
        >
          Hủy
        </button>
        <button 
          type="submit" 
          form="romooc-form"
          disabled={isSubmitting}
          className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition"
        >
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}
