"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Save, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  hoTen: z.string().min(1, "Họ tên không được trống"),
  soCCCD: z.string().optional(),
  soGPLX: z.string().optional(),
  hangGPLX: z.string().optional(),
  ngayHetHanGPLX: z.string().optional().transform(v => v ? new Date(v).toISOString() : null),
  soDienThoai: z.string().optional(),
  trangThai: z.string().default("dang_lam_viec"),
  soHopDongLaoDong: z.string().optional(),
  ngayHetHanHopDong: z.string().optional().transform(v => v ? new Date(v).toISOString() : null),
  soBaoHiemXaHoi: z.string().optional(),
  ghiChu: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function TaiXeFormModal({ 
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
      hoTen: "", soCCCD: "", soGPLX: "", hangGPLX: "", ngayHetHanGPLX: "", soDienThoai: "", trangThai: "dang_lam_viec", soHopDongLaoDong: "", ngayHetHanHopDong: "", soBaoHiemXaHoi: "", ghiChu: "",
    }
  });

  useEffect(() => {
    setIsReadOnly(readOnly);
    if (initialData) {
      reset({
        hoTen: initialData.hoTen, 
        soCCCD: initialData.soCCCD || "", 
        soGPLX: initialData.soGPLX || "", 
        hangGPLX: initialData.hangGPLX || "", 
        ngayHetHanGPLX: initialData.ngayHetHanGPLX ? new Date(initialData.ngayHetHanGPLX).toISOString().split('T')[0] : "", 
        soDienThoai: initialData.soDienThoai || "", 
        trangThai: initialData.trangThai || "dang_lam_viec", 
        soHopDongLaoDong: initialData.soHopDongLaoDong || "",
        ngayHetHanHopDong: initialData.ngayHetHanHopDong ? new Date(initialData.ngayHetHanHopDong).toISOString().split('T')[0] : "",
        soBaoHiemXaHoi: initialData.soBaoHiemXaHoi || "",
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
      const url = initialData ? `/api/tai-xe/${initialData.id}` : `/api/tai-xe`;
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
      title={initialData ? "Sửa thông tin" : "Thêm mới"}
      width="md"
    >
      <div className="p-6 overflow-y-auto">
        <form id="taixe-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <fieldset disabled={isReadOnly} className="space-y-4">
          
    <div>
      <label className="block text-sm font-medium mb-1">Họ tên đầy đủ *</label>
      <input {...register("hoTen")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.hoTen && <span className="text-red-500 text-xs">{String(errors.hoTen.message)}</span>}
    </div>
    
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Số CCCD</label>
        <input {...register("soCCCD")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Số điện thoại</label>
        <input {...register("soDienThoai")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      </div>
    </div>
    
    <div className="grid grid-cols-3 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Số GPLX</label>
        <input {...register("soGPLX")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Hạng</label>
        <select {...register("hangGPLX")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
          <option value="">Chọn hạng</option>
          <option value="B2">B2</option>
          <option value="C">C</option>
          <option value="D">D</option>
          <option value="E">E</option>
          <option value="FC">FC</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Ngày HH GPLX</label>
        <input type="date" {...register("ngayHetHanGPLX")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white" />
      </div>
    </div>
    
    <div>
      <label className="block text-sm font-medium mb-1">Trạng thái</label>
      <select {...register("trangThai")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
        <option value="dang_lam_viec">Đang làm việc</option>
        <option value="nghi_viec">Nghỉ việc</option>
      </select>
    </div>

    <hr className="my-4" />
    <h4 className="font-medium text-slate-800">Thông tin Hợp đồng</h4>
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="block text-sm font-medium mb-1">Số HĐLĐ</label>
        <input {...register("soHopDongLaoDong")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Ngày hết hạn HĐLĐ</label>
        <input type="date" {...register("ngayHetHanHopDong")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white" />
      </div>
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Số BHXH</label>
      <input {...register("soBaoHiemXaHoi")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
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

      <div className="p-4 border-t bg-gray-50 flex justify-end gap-3 rounded-b-xl sticky bottom-0 z-10">
  {isReadOnly ? (
    <>
      <button type="button" onClick={() => setIsReadOnly(false)} className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">Chỉnh sửa</button>
      <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Đóng</button>
    </>
  ) : (
    <>
      <button type="button" onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Hủy</button>
      <button type="submit" form="taixe-form" disabled={isSubmitting} className="px-4 py-2 bg-primary-600 text-white rounded-lg flex items-center gap-2">
        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Lưu
      </button>
    </>
  )}
</div>
</FormModal>
  );
}
