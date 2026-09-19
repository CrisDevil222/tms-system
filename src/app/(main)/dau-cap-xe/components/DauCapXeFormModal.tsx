"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  xeId: z.coerce.number(),
  ngayCap: z.string().min(1, "Không được để trống"),
  soLit: z.coerce.number(),
  donGia: z.coerce.number().optional().nullable(),
  thanhTien: z.coerce.number().optional().nullable(),
  ghiChu: z.string().optional().nullable().or(z.literal(''))
});

export default function DauCapXeFormModal({ 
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
    if (isOpen) {
      fetch('/api/xe?limit=1000').then(res => res.json()).then(json => {
        if(json.data) {
          setXeOptions(json.data.map((x: any) => ({ value: String(x.id), label: x.bienSoXe })));
        }
      });
    }
  }, [isOpen]);

  const soLit = watch("soLit");
  const donGia = watch("donGia");

  useEffect(() => {
    if (soLit && donGia) {
      const calc = parseFloat(soLit) * parseFloat(donGia);
      if (!isNaN(calc)) setValue("thanhTien", calc);
    }
  }, [soLit, donGia, setValue]);
  

  useEffect(() => {
    if (initialData) {
      reset({
        xeId: initialData?.xeId ? (typeof initialData.xeId === 'string' && initialData.xeId.includes('T') ? initialData.xeId.split('T')[0] : initialData.xeId) : "",
      ngayCap: initialData?.ngayCap ? (typeof initialData.ngayCap === 'string' && initialData.ngayCap.includes('T') ? initialData.ngayCap.split('T')[0] : initialData.ngayCap) : "",
      soLit: initialData?.soLit ? (typeof initialData.soLit === 'string' && initialData.soLit.includes('T') ? initialData.soLit.split('T')[0] : initialData.soLit) : "",
      donGia: initialData?.donGia ? (typeof initialData.donGia === 'string' && initialData.donGia.includes('T') ? initialData.donGia.split('T')[0] : initialData.donGia) : "",
      thanhTien: initialData?.thanhTien ? (typeof initialData.thanhTien === 'string' && initialData.thanhTien.includes('T') ? initialData.thanhTien.split('T')[0] : initialData.thanhTien) : "",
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
      if (data.ngayCap) data.ngayCap = new Date(data.ngayCap).toISOString();
      
      const url = initialData ? `/api/dau-cap-xe/${initialData.id}` : `/api/dau-cap-xe`;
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
      title={initialData ? "Cập nhật dầu cấp xe" : "Thêm dầu cấp xe mới"}
    >
      <div className="p-6">
        <form id="dau-cap-xe-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
    <div>
      <label className="block text-sm font-medium mb-1">Xe *</label>
      <Controller
        control={control}
        name="xeId"
        render={({ field }) => (
          <select {...field} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
            <option value="">Chọn xe...</option>
            {xeOptions.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      />
      {errors.xeId && <span className="text-red-500 text-xs">{String(errors.xeId.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Ngày cấp *</label>
      <input type="date" step="" {...register("ngayCap")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.ngayCap && <span className="text-red-500 text-xs">{String(errors.ngayCap.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Số lít *</label>
      <input type="number" step="any" {...register("soLit")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.soLit && <span className="text-red-500 text-xs">{String(errors.soLit.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Đơn giá</label>
      <input type="number" step="any" {...register("donGia")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.donGia && <span className="text-red-500 text-xs">{String(errors.donGia.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Thành tiền</label>
      <input type="number" step="any" {...register("thanhTien")} className="w-full px-3 py-2 border rounded-lg bg-gray-50 focus:outline-none" />
      {errors.thanhTien && <span className="text-red-500 text-xs">{String(errors.thanhTien.message)}</span>}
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
        <button type="submit" form="dau-cap-xe-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}

