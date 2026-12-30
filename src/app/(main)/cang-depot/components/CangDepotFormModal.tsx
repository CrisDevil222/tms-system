"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  tenCang: z.string().min(1, "Không được trống"), loai: z.string().optional(), diaChi: z.string().optional(), ghiChu: z.string().optional(),
});

export default function CangDepotFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: {
      tenCang: "", loai: "Cảng nâng", diaChi: "", ghiChu: "",
    }
  });

  useEffect(() => {
    if (initialData) {
      reset({
        tenCang: initialData.tenCang, loai: initialData.loai || "Cảng nâng", diaChi: initialData.diaChi || "", ghiChu: initialData.ghiChu || "",
      });
    } else {
      reset({
        tenCang: "", loai: "Cảng nâng", diaChi: "", ghiChu: "",
      });
    }
  }, [initialData, reset]);

  if (!isOpen) return null;

  const onSubmit: any = async (data: any) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/cang-depot/${initialData.id}` : `/api/cang-depot`;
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
    >
        <div className="p-6">
          <form id="cang-depot-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            
    <div><label className="block text-sm font-medium mb-1">Tên cảng *</label><input {...register("tenCang")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />{errors.tenCang && <span className="text-red-500 text-xs">{String(errors.tenCang.message)}</span>}</div>
    <div><label className="block text-sm font-medium mb-1">Loại</label>
      <select {...register("loai")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
        <option value="Cảng nâng">Cảng nâng</option>
        <option value="Bãi nâng">Bãi nâng</option>
        <option value="Cảng hạ">Cảng hạ</option>
        <option value="Bãi hạ">Bãi hạ</option>
        <option value="CFS">CFS</option>
        <option value="Cảng">Cảng</option>
        <option value="Depot">Depot</option>
      </select>
    </div>
    <div><label className="block text-sm font-medium mb-1">Địa chỉ</label><input {...register("diaChi")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" /></div>
    <div><label className="block text-sm font-medium mb-1">Ghi chú</label><textarea {...register("ghiChu")} rows={2} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 resize-none"></textarea></div>
  
          </form>
        </div>

        <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">Hủy</button>
          <button type="submit" form="cang-depot-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
            {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
            {isSubmitting ? "Đang lưu..." : "Lưu lại"}
          </button>
        </div>
    </FormModal>
  );
}

