"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  loaiXe: z.string().optional().nullable().or(z.literal('')),
  quangDuongKm: z.coerce.number().optional().nullable(),
  dinhMucLit: z.coerce.number().optional().nullable(),
  ghiChu: z.string().optional().nullable().or(z.literal(''))
});

export default function DinhMucDauFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [xeOptions, setXeOptions] = useState<any[]>([]);

  const { register, handleSubmit, formState: { errors }, reset, control, watch, setValue } = useForm<any>({
    resolver: zodResolver(schema),
  });

  

  useEffect(() => {
    if (initialData) {
      reset({
        loaiXe: initialData?.loaiXe ? (typeof initialData.loaiXe === 'string' && initialData.loaiXe.includes('T') ? initialData.loaiXe.split('T')[0] : initialData.loaiXe) : "",
      quangDuongKm: initialData?.quangDuongKm ? (typeof initialData.quangDuongKm === 'string' && initialData.quangDuongKm.includes('T') ? initialData.quangDuongKm.split('T')[0] : initialData.quangDuongKm) : "",
      dinhMucLit: initialData?.dinhMucLit ? (typeof initialData.dinhMucLit === 'string' && initialData.dinhMucLit.includes('T') ? initialData.dinhMucLit.split('T')[0] : initialData.dinhMucLit) : "",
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
      
      
      const url = initialData ? `/api/dinh-muc-dau/${initialData.id}` : `/api/dinh-muc-dau`;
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
        alert("Có lỗi xảy ra");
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
      title={initialData ? "Cập nhật định mức dầu" : "Thêm định mức dầu mới"}
    >
      <div className="p-6">
        <form id="dinh-muc-dau-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
    <div>
      <label className="block text-sm font-medium mb-1">Loại xe</label>
      <input type="text" step="" {...register("loaiXe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.loaiXe && <span className="text-red-500 text-xs">{String(errors.loaiXe.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Quãng đường (km)</label>
      <input type="number" step="any" {...register("quangDuongKm")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.quangDuongKm && <span className="text-red-500 text-xs">{String(errors.quangDuongKm.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Định mức (lít)</label>
      <input type="number" step="any" {...register("dinhMucLit")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.dinhMucLit && <span className="text-red-500 text-xs">{String(errors.dinhMucLit.message)}</span>}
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
        <button type="submit" form="dinh-muc-dau-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}

