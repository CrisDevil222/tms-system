"use client";

import { useEffect, useState } from "react";
import { Save, Loader2, Info } from "lucide-react";
import FormModal from "@/components/ui/FormModal";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const schema = z.object({
  maKhachHang: z.string().min(1, "Vui lòng nhập tên viết tắt"),
  tenKhachHang: z.string().min(1, "Vui lòng nhập tên đầy đủ"),
  diaChi: z.string().optional(),
  email: z.string().optional(),
  diaChiGiaoHangChinh: z.string().optional(),
  soHopDongKinhTe: z.string().optional(),
  ngayKyHopDongKinhTe: z.string().optional(),
  ngayHetHanHopDongKinhTe: z.string().optional(),
  maSoThue: z.string().optional(),
  emailHoaDon: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function KhachHangFormModal({ 
  isOpen, onClose, initialData, onSuccess, readOnly = false
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void; readOnly?: boolean
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(readOnly);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: {
      maKhachHang: "", tenKhachHang: "", diaChi: "", email: "", diaChiGiaoHangChinh: "", 
      soHopDongKinhTe: "", ngayKyHopDongKinhTe: "", ngayHetHanHopDongKinhTe: "", maSoThue: "", emailHoaDon: ""
    }
  });

  useEffect(() => {
    setIsReadOnly(readOnly);
    if (initialData) {
      reset({
        maKhachHang: initialData.maKhachHang, 
        tenKhachHang: initialData.tenKhachHang, 
        diaChi: initialData.diaChi || "", 
        email: initialData.email || "", 
        diaChiGiaoHangChinh: initialData.diaChiGiaoHangChinh || "",
        soHopDongKinhTe: initialData.soHopDongKinhTe || "",
        ngayKyHopDongKinhTe: initialData.ngayKyHopDongKinhTe ? new Date(initialData.ngayKyHopDongKinhTe).toISOString().split('T')[0] : "",
        ngayHetHanHopDongKinhTe: initialData.ngayHetHanHopDongKinhTe ? new Date(initialData.ngayHetHanHopDongKinhTe).toISOString().split('T')[0] : "",
        maSoThue: initialData.maSoThue || "",
        emailHoaDon: initialData.emailHoaDon || ""
      });
    } else {
      reset({
        maKhachHang: "", tenKhachHang: "", diaChi: "", email: "", diaChiGiaoHangChinh: "", 
        soHopDongKinhTe: "", ngayKyHopDongKinhTe: "", ngayHetHanHopDongKinhTe: "", maSoThue: "", emailHoaDon: ""
      });
    }
  }, [initialData, reset, isOpen, readOnly]);

  if (!isOpen) return null;

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/khach-hang/${initialData.id}` : `/api/khach-hang`;
      const method = initialData ? "PATCH" : "POST";
      
      const payload: any = { ...data };
      if (payload.maKhachHang) payload.maKhachHang = String(payload.maKhachHang).toUpperCase();
      if (payload.tenKhachHang) payload.tenKhachHang = String(payload.tenKhachHang).toUpperCase();
      if (payload.ngayKyHopDongKinhTe) payload.ngayKyHopDongKinhTe = new Date(payload.ngayKyHopDongKinhTe).toISOString();
      else payload.ngayKyHopDongKinhTe = null;

      if (payload.ngayHetHanHopDongKinhTe) payload.ngayHetHanHopDongKinhTe = new Date(payload.ngayHetHanHopDongKinhTe).toISOString();
      else payload.ngayHetHanHopDongKinhTe = null;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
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
      title={initialData ? "Sửa thông tin Khách hàng" : "Thêm Khách hàng mới"}
    >
      <div className="p-6">
        <form id="khach-hang-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <fieldset disabled={isReadOnly} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Tên viết tắt *</label>
              <input {...register("maKhachHang", { onChange: (e) => e.target.value = e.target.value.toUpperCase() })} 
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 uppercase" />
              {errors.maKhachHang && <span className="text-red-500 text-xs">{String(errors.maKhachHang.message)}</span>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Tên đầy đủ *</label>
              <input {...register("tenKhachHang")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
              {errors.tenKhachHang && <span className="text-red-500 text-xs">{String(errors.tenKhachHang.message)}</span>}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Địa chỉ đăng ký kinh doanh</label>
            <input {...register("diaChi")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Liên hệ</label>
              <input {...register("email")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" placeholder="Số điện thoại hoặc Email" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Địa chỉ giao hàng thường xuyên</label>
              <input {...register("diaChiGiaoHangChinh")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
            </div>
          </div>

          <div className="pt-2 border-t mt-4">
            <h4 className="font-semibold text-gray-700 mb-3">Thông tin hợp đồng</h4>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Số hợp đồng kinh tế</label>
                <input {...register("soHopDongKinhTe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ngày ký HĐ</label>
                <input type="date" {...register("ngayKyHopDongKinhTe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Ngày hết hạn HĐ</label>
                <input type="date" {...register("ngayHetHanHopDongKinhTe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
              </div>
            </div>
          </div>

          <div className="pt-2 border-t mt-4">
            <h4 className="font-semibold text-gray-700 mb-3">Thông tin xuất hóa đơn</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Mã số thuế</label>
                <input {...register("maSoThue")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Email xuất hóa đơn</label>
                <input {...register("emailHoaDon")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
              </div>
            </div>
          </div>

          </fieldset>
          {isReadOnly && initialData && (
            <div className="pt-4 mt-4 border-t border-gray-100 text-xs text-gray-500 space-y-1">
              <p>Ngày tạo: {new Date(initialData.createdAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'medium' })}</p>
              <p>Cập nhật lần cuối: {new Date(initialData.updatedAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'medium' })}</p>
            </div>
          )}
  
        </form>
      </div>
      <div className="p-4 border-t bg-gray-50 flex justify-end gap-3 rounded-b-xl">
        {isReadOnly ? (
          <>
            <button onClick={() => setIsReadOnly(false)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
              Chỉnh sửa
            </button>
            <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Đóng</button>
          </>
        ) : (
          <>
            <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Hủy</button>
            <button type="submit" form="khach-hang-form" disabled={isSubmitting} className="px-4 py-2 bg-primary-600 text-white rounded-lg flex items-center gap-2">
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Lưu
            </button>
          </>
        )}
      </div>
    </FormModal>
  );
}