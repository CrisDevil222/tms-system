"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  vatTuId: z.coerce.number(),
  ngayXuat: z.string().min(1, "Không được để trống"),
  soLuong: z.coerce.number(),
  xeId: z.coerce.number().optional().nullable().or(z.literal('')),
  nguoiNhan: z.string().optional().nullable().or(z.literal('')),
  lyDoXuat: z.string().optional().nullable().or(z.literal('')),
  ghiChu: z.string().optional().nullable().or(z.literal(''))
});

export default function XuatKhoFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [xeOptions, setXeOptions] = useState<any[]>([]);
  const [vatTuOptions, setVatTuOptions] = useState<any[]>([]);

  const { register, handleSubmit, formState: { errors }, reset, control, watch, setValue } = useForm<any>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (isOpen) {
      fetch('/api/xe?limit=1000').then(res => res.json()).then(json => {
        if(json.data) setXeOptions(json.data.map((x: any) => ({ value: String(x.id), label: x.bienSoXe })));
      });
      fetch('/api/vat-tu-phu-tung?limit=1000').then(res => res.json()).then(json => {
        if(json.data) setVatTuOptions(json.data.map((x: any) => ({ value: String(x.id), label: x.tenVatTu, ton: x.soLuongTon })));
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      reset({
        vatTuId: initialData?.vatTuId ? (typeof initialData.vatTuId === 'string' && initialData.vatTuId.includes('T') ? initialData.vatTuId.split('T')[0] : initialData.vatTuId) : "",
      ngayXuat: initialData?.ngayXuat ? (typeof initialData.ngayXuat === 'string' && initialData.ngayXuat.includes('T') ? initialData.ngayXuat.split('T')[0] : initialData.ngayXuat) : "",
      soLuong: initialData?.soLuong ? (typeof initialData.soLuong === 'string' && initialData.soLuong.includes('T') ? initialData.soLuong.split('T')[0] : initialData.soLuong) : "",
      xeId: initialData?.xeId ? (typeof initialData.xeId === 'string' && initialData.xeId.includes('T') ? initialData.xeId.split('T')[0] : initialData.xeId) : "",
      nguoiNhan: initialData?.nguoiNhan ? (typeof initialData.nguoiNhan === 'string' && initialData.nguoiNhan.includes('T') ? initialData.nguoiNhan.split('T')[0] : initialData.nguoiNhan) : "",
      lyDoXuat: initialData?.lyDoXuat ? (typeof initialData.lyDoXuat === 'string' && initialData.lyDoXuat.includes('T') ? initialData.lyDoXuat.split('T')[0] : initialData.lyDoXuat) : "",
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
      if (data.ngayXuat) data.ngayXuat = new Date(data.ngayXuat).toISOString();
      
      const url = initialData ? `/api/xuat-kho/${initialData.id}` : `/api/xuat-kho`;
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
      title={initialData ? "Cập nhật xuất kho" : "Thêm xuất kho mới"}
    >
      <div className="p-6">
        {initialData && <div className="mb-4 text-sm text-amber-600 bg-amber-50 p-2 rounded">Chỉ có thể sửa đổi thông tin văn bản. Không thể đổi vật tư hay số lượng sau khi xuất, vui lòng xóa và tạo lại nếu sai.</div>}
        <form id="xuat-kho-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
    <div>
      <label className="block text-sm font-medium mb-1">Vật tư *</label>
      <Controller
        control={control}
        name="vatTuId"
        render={({ field }) => (
          <select {...field} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white" disabled={!!initialData}>
            <option value="">Chọn vật tư...</option>
            {vatTuOptions.map((o: any) => <option key={o.value} value={o.value}>{o.label} (Tồn: {o.ton})</option>)}
          </select>
        )}
      />
      {errors.vatTuId && <span className="text-red-500 text-xs">{String(errors.vatTuId.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Ngày xuất *</label>
      <input type="date" step="" {...register("ngayXuat")}  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100" />
      {errors.ngayXuat && <span className="text-red-500 text-xs">{String(errors.ngayXuat.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Số lượng *</label>
      <input type="number" step="any" {...register("soLuong")} disabled={!!initialData} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100" />
      {errors.soLuong && <span className="text-red-500 text-xs">{String(errors.soLuong.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Xe</label>
      <Controller
        control={control}
        name="xeId"
        render={({ field }) => (
          <select {...field} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white" disabled={!!initialData}>
            <option value="">Chọn xe...</option>
            {xeOptions.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      />
      {errors.xeId && <span className="text-red-500 text-xs">{String(errors.xeId.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Người nhận</label>
      <input type="text" step="" {...register("nguoiNhan")}  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100" />
      {errors.nguoiNhan && <span className="text-red-500 text-xs">{String(errors.nguoiNhan.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Lý do xuất</label>
      <input type="text" step="" {...register("lyDoXuat")}  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100" />
      {errors.lyDoXuat && <span className="text-red-500 text-xs">{String(errors.lyDoXuat.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Ghi chú</label>
      <input type="text" step="" {...register("ghiChu")}  className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100" />
      {errors.ghiChu && <span className="text-red-500 text-xs">{String(errors.ghiChu.message)}</span>}
    </div>
          </div>
        </form>
      </div>

      <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">Hủy</button>
        <button type="submit" form="xuat-kho-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}

