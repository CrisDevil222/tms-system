"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Save, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  bienSoXe: z.string().min(1, "Biển số không được trống"),
  loaiXe: z.string().optional(),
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
      bienSoXe: "", loaiXe: "", trongTai: undefined, namSanXuat: undefined, trangThai: "hoat_dong", ghiChu: "",
    }
  });

  useEffect(() => {
    if (initialData) {
      reset({
        bienSoXe: initialData.bienSoXe, loaiXe: initialData.loaiXe || "", trongTai: initialData.trongTai, namSanXuat: initialData.namSanXuat, trangThai: initialData.trangThai || "hoat_dong", ghiChu: initialData.ghiChu || "",
      });
    } else {
      reset({
        bienSoXe: "", loaiXe: "", trongTai: undefined, namSanXuat: undefined, trangThai: "hoat_dong", ghiChu: "",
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
      title={initialData ? "Sửa thông tin" : "Thêm mới"}
      width="md"
    >
      <div className="p-6 overflow-y-auto">
        <form id="xe-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          
    <div><label className="block text-sm font-medium mb-1">Biển số xe *</label><input {...register("bienSoXe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
    <div><label className="block text-sm font-medium mb-1">Loại xe</label><input {...register("loaiXe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
    <div className="grid grid-cols-2 gap-4">
      <div><label className="block text-sm font-medium mb-1">Trọng tải (tấn)</label><input type="number" step="0.1" {...register("trongTai")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
      <div><label className="block text-sm font-medium mb-1">Năm sản xuất</label><input type="number" {...register("namSanXuat")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Trạng thái</label>
      <select {...register("trangThai")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
        <option value="hoat_dong">Hoạt động</option>
        <option value="sua_chua">Sửa chữa</option>
        <option value="ngung_hoat_dong">Ngưng hoạt động</option>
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

