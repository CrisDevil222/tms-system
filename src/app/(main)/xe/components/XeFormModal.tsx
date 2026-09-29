"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Save, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  loaiNhaXe: z.string().default("noi_bo"),
  loaiPhuongTien: z.string().optional(),
  bienSoXe: z.string().min(1, "Biển số không được trống"),
  loaiXe: z.string().optional(),
  soKhung: z.string().optional(),
  soMay: z.string().optional(),
  nhanHieu: z.string().optional(),
  thoiHanDangKiem: z.string().optional().transform(v => v ? new Date(v).toISOString() : null),
  trongTai: z.coerce.number().optional(),
  namSanXuat: z.coerce.number().optional(),
  trangThai: z.string().default("hoat_dong"),
  ghiChu: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function XeFormModal({ 
  isOpen, 
  onClose, 
  initialData, 
  onSuccess, 
  readOnly = false 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  initialData: any; 
  onSuccess: () => void;
  readOnly?: boolean;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(readOnly);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: {
      loaiNhaXe: "noi_bo", loaiPhuongTien: "", bienSoXe: "", loaiXe: "", soKhung: "", soMay: "", nhanHieu: "", thoiHanDangKiem: "", trongTai: undefined, namSanXuat: undefined, trangThai: "hoat_dong", ghiChu: "",
    }
  });

  useEffect(() => {
    setIsReadOnly(readOnly);
    if (initialData) {
      reset({
        loaiNhaXe: initialData.loaiNhaXe || "noi_bo",
        loaiPhuongTien: initialData.loaiPhuongTien || "",
        bienSoXe: initialData.bienSoXe, 
        loaiXe: initialData.loaiXe || "", 
        soKhung: initialData.soKhung || "",
        soMay: initialData.soMay || "",
        nhanHieu: initialData.nhanHieu || "",
        thoiHanDangKiem: initialData.thoiHanDangKiem ? new Date(initialData.thoiHanDangKiem).toISOString().split('T')[0] : "",
        trongTai: initialData.trongTai, 
        namSanXuat: initialData.namSanXuat, 
        trangThai: initialData.trangThai || "hoat_dong", 
        ghiChu: initialData.ghiChu || "",
      });
    } else {
      reset({
        loaiNhaXe: "noi_bo", loaiPhuongTien: "", bienSoXe: "", loaiXe: "", soKhung: "", soMay: "", nhanHieu: "", thoiHanDangKiem: "", trongTai: undefined, namSanXuat: undefined, trangThai: "hoat_dong", ghiChu: "",
      });
    }
  }, [initialData, reset]);

  if (!isOpen) return null;

  const onSubmit: any = async (data: any) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/xe/${initialData.id}` : `/api/xe`;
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
      title={initialData ? "Sửa thông tin Xe" : "Thêm Xe mới"}
      width="md"
    >
      <div className="p-6 overflow-y-auto">
        <form id="xe-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <fieldset disabled={isReadOnly} className="space-y-4">
          
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Loại nhà xe</label>
        <select {...register("loaiNhaXe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
          <option value="noi_bo">Nội bộ</option>
          <option value="ngoai">Ngoài</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Loại phương tiện</label>
        <select {...register("loaiPhuongTien")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
          <option value="">Chọn loại</option>
          <option value="xe_dau_keo">Xe đầu kéo</option>
          <option value="xe_tai">Xe tải</option>
        </select>
      </div>
    </div>

    <div>
      <label className="block text-sm font-medium mb-1">Biển số xe *</label>
      <input {...register("bienSoXe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.bienSoXe && <span className="text-red-500 text-xs">{String(errors.bienSoXe.message)}</span>}
    </div>
    
    <div>
      <label className="block text-sm font-medium mb-1">Loại xe (Mô tả thêm)</label>
      <input {...register("loaiXe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
    </div>

    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Số khung</label>
        <input {...register("soKhung")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Số máy</label>
        <input {...register("soMay")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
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

    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Trọng tải (tấn)</label>
        <input type="number" step="0.1" {...register("trongTai")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Năm sản xuất</label>
        <input type="number" {...register("namSanXuat")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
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
  
          </fieldset>
          {isReadOnly && initialData && (
            <div className="pt-4 mt-4 border-t border-gray-100 text-xs text-gray-500 space-y-1">
              <p>NgAy to: {new Date(initialData.createdAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'medium' })}</p>
              <p>Cp nht l n cui: {new Date(initialData.updatedAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'medium' })}</p>
            </div>
          )}
  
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
          form="xe-form"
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
