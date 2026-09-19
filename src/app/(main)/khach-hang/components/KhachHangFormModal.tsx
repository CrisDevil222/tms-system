"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  maKhachHang: z.string().min(1, "Mã không được trống"),
  tenKhachHang: z.string().min(1, "Tên không được trống"),
  sdt: z.string().optional(),
  email: z.string().optional(),
  diaChi: z.string().optional(),
  maSoThue: z.string().optional(),
  tenXuatHoaDon: z.string().optional(),
  diaChiXuatHoaDon: z.string().optional(),
  emailHoaDon: z.string().optional(),
  ghiChu: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function KhachHangFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: {
      maKhachHang: "", tenKhachHang: "", sdt: "", email: "", diaChi: "", maSoThue: "",
      tenXuatHoaDon: "",
      diaChiXuatHoaDon: "",
      emailHoaDon: "",
      ghiChu: "",
    }
  });

  useEffect(() => {
    if (initialData) {
      reset({
        maKhachHang: initialData.maKhachHang, tenKhachHang: initialData.tenKhachHang, sdt: initialData.sdt || "", email: initialData.email || "", diaChi: initialData.diaChi || "", maSoThue: initialData.maSoThue || "",
        tenXuatHoaDon: initialData.tenXuatHoaDon || "",
        diaChiXuatHoaDon: initialData.diaChiXuatHoaDon || "",
        emailHoaDon: initialData.emailHoaDon || "",
        ghiChu: initialData.ghiChu || "",
      });
    } else {
      reset();
    }
  }, [initialData, reset]);

  if (!isOpen) return null;

  const onSubmit: any = async (data: any) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/khach-hang/${initialData.id}` : `/api/khach-hang`;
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
      title={initialData ? "Sửa thông tin Khách Hàng" : "Thêm Khách Hàng mới"}
    >
        <div className="p-6">
          <form id="khach-hang-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            
    <div><label className="block text-sm font-medium mb-1">Mã khách hàng *</label><input {...register("maKhachHang")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />{errors.maKhachHang && <span className="text-red-500 text-xs">{String(errors.maKhachHang.message)}</span>}</div>
    <div><label className="block text-sm font-medium mb-1">Tên khách hàng *</label><input {...register("tenKhachHang")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />{errors.tenKhachHang && <span className="text-red-500 text-xs">{String(errors.tenKhachHang.message)}</span>}</div>
    <div className="grid grid-cols-2 gap-4">
      <div><label className="block text-sm font-medium mb-1">SĐT</label><input {...register("sdt")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
      <div><label className="block text-sm font-medium mb-1">Email</label><input {...register("email")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
    </div>
    <div><label className="block text-sm font-medium mb-1">Địa chỉ</label><input {...register("diaChi")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
    <div><label className="block text-sm font-medium mb-1">Ghi chú</label><textarea {...register("ghiChu")} rows={2} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 resize-none"></textarea></div>
  
          </form>
        </div>

        <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">Hủy</button>
          <button type="submit" form="khach-hang-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
            {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
            {isSubmitting ? "Đang lưu..." : "Lưu lại"}
          </button>
        </div>
    </FormModal>
  );
}

