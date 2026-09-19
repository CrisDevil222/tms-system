"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  tenHangHoa: z.string().min(1, "Không được để trống"),
  donViTinh: z.string().optional().nullable().or(z.literal('')),
  ghiChu: z.string().optional().nullable().or(z.literal(''))
});

export default function HangHoaFormModal({ 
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
        tenHangHoa: initialData?.tenHangHoa ? (typeof initialData.tenHangHoa === 'string' && initialData.tenHangHoa.includes('T') ? initialData.tenHangHoa.split('T')[0] : initialData.tenHangHoa) : "",
      donViTinh: initialData?.donViTinh ? (typeof initialData.donViTinh === 'string' && initialData.donViTinh.includes('T') ? initialData.donViTinh.split('T')[0] : initialData.donViTinh) : "",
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
      
      
      const url = initialData ? `/api/hang-hoa/${initialData.id}` : `/api/hang-hoa`;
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
      title={initialData ? "Cập nhật hàng hóa" : "Thêm hàng hóa mới"}
    >
      <div className="p-6">
        <form id="hang-hoa-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
    <div>
      <label className="block text-sm font-medium mb-1">Tên hàng hóa *</label>
      <input type="text" step="" {...register("tenHangHoa")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.tenHangHoa && <span className="text-red-500 text-xs">{String(errors.tenHangHoa.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Đơn vị tính</label>
      <input type="text" step="" {...register("donViTinh")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.donViTinh && <span className="text-red-500 text-xs">{String(errors.donViTinh.message)}</span>}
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
        <button type="submit" form="hang-hoa-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}

