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
  maSoThue: z.string().optional(),
  email: z.string().optional(),
  diaChiDangKyKinhDoanh: z.string().optional(),
  diaChiGiaoHangChinh: z.string().optional(),
  soHopDongKinhTe: z.string().optional(),
  tenXuatHoaDon: z.string().optional(),
  diaChiXuatHoaDon: z.string().optional(),
  emailHoaDon: z.string().optional(),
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
      maKhachHang: "", tenKhachHang: "", maSoThue: "", email: "", diaChiDangKyKinhDoanh: "", diaChiGiaoHangChinh: "", soHopDongKinhTe: "",
      tenXuatHoaDon: "",
      diaChiXuatHoaDon: "",
      emailHoaDon: "",
    }
  });

  useEffect(() => {
    if (initialData) {
      reset({
        maKhachHang: initialData.maKhachHang, 
        tenKhachHang: initialData.tenKhachHang, 
        maSoThue: initialData.maSoThue || "", 
        email: initialData.email || "", 
        diaChiDangKyKinhDoanh: initialData.diaChiDangKyKinhDoanh || "", 
        diaChiGiaoHangChinh: initialData.diaChiGiaoHangChinh || "",
        soHopDongKinhTe: initialData.soHopDongKinhTe || "",
        tenXuatHoaDon: initialData.tenXuatHoaDon || "",
        diaChiXuatHoaDon: initialData.diaChiXuatHoaDon || "",
        emailHoaDon: initialData.emailHoaDon || "",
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
            
    <div>
      <label className="block text-sm font-medium mb-1">Tên viết tắt *</label>
      <input {...register("maKhachHang", { onChange: (e) => e.target.value = e.target.value.toUpperCase() })} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 uppercase" />
      {errors.maKhachHang && <span className="text-red-500 text-xs">{String(errors.maKhachHang.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Tên khách hàng (đầy đủ) *</label>
      <input {...register("tenKhachHang")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.tenKhachHang && <span className="text-red-500 text-xs">{String(errors.tenKhachHang.message)}</span>}
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Mã số thuế</label>
        <input {...register("maSoThue")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Liên hệ</label>
        <input {...register("email")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" placeholder="Số điện thoại hoặc Email" />
      </div>
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Địa chỉ đăng ký kinh doanh</label>
      <input {...register("diaChiDangKyKinhDoanh")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Địa chỉ giao hàng chính</label>
      <input {...register("diaChiGiaoHangChinh")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Số hợp đồng kinh tế</label>
      <input {...register("soHopDongKinhTe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
    </div>

    <hr className="my-4" />
    <h4 className="font-medium text-slate-800">Thông tin xuất hóa đơn</h4>
    <div><label className="block text-sm font-medium mb-1">Tên xuất hóa đơn</label><input {...register("tenXuatHoaDon")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
    <div><label className="block text-sm font-medium mb-1">Địa chỉ xuất hóa đơn</label><input {...register("diaChiXuatHoaDon")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
    <div><label className="block text-sm font-medium mb-1">Email nhận hóa đơn</label><input {...register("emailHoaDon")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>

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
