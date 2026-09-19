"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Save, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  hoTen: z.string().min(1, "Họ tên không được trống"),
  soDienThoai: z.string().optional(),
  soCCCD: z.string().optional(),
  soGPLX: z.string().optional(),
  hangGPLX: z.string().optional(),
  ngayHetHanGPLX: z.string().optional().transform(v => v ? new Date(v).toISOString() : null),
  diaChi: z.string().optional(),
  trangThai: z.string().default("dang_lam_viec"),
  ghiChu: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function TaiXeFormModal({ 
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
      hoTen: "", soDienThoai: "", soCCCD: "", soGPLX: "", hangGPLX: "", ngayHetHanGPLX: "", diaChi: "", trangThai: "dang_lam_viec", ghiChu: "",
    }
  });

  useEffect(() => {
    if (initialData) {
      reset({
        hoTen: initialData.hoTen, soDienThoai: initialData.soDienThoai || "", soCCCD: initialData.soCCCD || "", soGPLX: initialData.soGPLX || "", hangGPLX: initialData.hangGPLX || "", ngayHetHanGPLX: initialData.ngayHetHanGPLX ? new Date(initialData.ngayHetHanGPLX).toISOString().split('T')[0] : "", diaChi: initialData.diaChi || "", trangThai: initialData.trangThai || "dang_lam_viec", ghiChu: initialData.ghiChu || "",
      });
    } else {
      reset({
        hoTen: "", soDienThoai: "", soCCCD: "", soGPLX: "", hangGPLX: "", ngayHetHanGPLX: "", diaChi: "", trangThai: "dang_lam_viec", ghiChu: "",
      });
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
          
    <div><label className="block text-sm font-medium mb-1">Họ tên *</label><input {...register("hoTen")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
    <div className="grid grid-cols-2 gap-4">
      <div><label className="block text-sm font-medium mb-1">SĐT</label><input {...register("soDienThoai")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
      <div><label className="block text-sm font-medium mb-1">Số CCCD</label><input {...register("soCCCD")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
    </div>
    <div className="grid grid-cols-3 gap-4">
      <div><label className="block text-sm font-medium mb-1">Số GPLX</label><input {...register("soGPLX")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
      <div><label className="block text-sm font-medium mb-1">Hạng</label><input {...register("hangGPLX")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
      <div><label className="block text-sm font-medium mb-1">Ngày HH</label><input type="date" {...register("ngayHetHanGPLX")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white" /></div>
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Trạng thái</label>
      <select {...register("trangThai")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
        <option value="dang_lam_viec">Đang làm việc</option>
        <option value="nghi_viec">Nghỉ việc</option>
      </select>
    </div>
    <div><label className="block text-sm font-medium mb-1">Ghi chú</label><textarea {...register("ghiChu")} rows={2} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 resize-none"></textarea></div>
  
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
          form="taixe-form"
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

