"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const ISO_CURRENCIES = [
  { code: 'USD', name: 'Đô la Mỹ' },
  { code: 'EUR', name: 'Euro' },
  { code: 'JPY', name: 'Yên Nhật' },
  { code: 'CNY', name: 'Nhân dân tệ' },
  { code: 'KRW', name: 'Won Hàn Quốc' },
  { code: 'GBP', name: 'Bảng Anh' },
  { code: 'SGD', name: 'Đô la Singapore' },
  { code: 'THB', name: 'Baht Thái' },
  { code: 'VND', name: 'Đồng Việt Nam' }
];

const schema = z.object({
  loaiTienTe: z.string().min(1, "Không được để trống"),
  tyGia: z.coerce.number(),
  donViQuyDoi: z.string().optional().nullable().or(z.literal('')),
  ngayApDung: z.string().min(1, "Không được để trống"),
  ghiChu: z.string().optional().nullable().or(z.literal(''))
}).refine(data => data.loaiTienTe !== data.donViQuyDoi, { message: 'Đơn vị quy đổi không được trùng với loại tiền tệ', path: ['donViQuyDoi'] });

export default function TyGiaTienTeFormModal({ 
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
        loaiTienTe: initialData?.loaiTienTe ? (typeof initialData.loaiTienTe === 'string' && initialData.loaiTienTe.includes('T') ? initialData.loaiTienTe.split('T')[0] : initialData.loaiTienTe) : "",
      tyGia: initialData?.tyGia ? (typeof initialData.tyGia === 'string' && initialData.tyGia.includes('T') ? initialData.tyGia.split('T')[0] : initialData.tyGia) : "",
      donViQuyDoi: initialData?.donViQuyDoi || "VND",
      ngayApDung: initialData?.ngayApDung ? (typeof initialData.ngayApDung === 'string' && initialData.ngayApDung.includes('T') ? initialData.ngayApDung.split('T')[0] : initialData.ngayApDung) : "",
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
      if (data.ngayApDung) data.ngayApDung = new Date(data.ngayApDung).toISOString();
      
      const url = initialData ? `/api/ty-gia-tien-te/${initialData.id}` : `/api/ty-gia-tien-te`;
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
        const err = await res.json(); alert(err.error || "Có lỗi xảy ra");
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
      title={initialData ? "Cập nhật tỷ giá quy đổi tiền tệ" : "Thêm tỷ giá quy đổi tiền tệ mới"}
    >
      <div className="p-6">
        <form id="ty-gia-tien-te-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
    <div>
      <label className="block text-sm font-medium mb-1">Loại tiền tệ *</label>
      <select {...register("loaiTienTe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
        <option value="">Chọn loại tiền tệ</option>
        {ISO_CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} - {c.name}</option>)}
      </select>
      {errors.loaiTienTe && <span className="text-red-500 text-xs">{String(errors.loaiTienTe.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Tỷ giá *</label>
      <input type="number" step="any" {...register("tyGia")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.tyGia && <span className="text-red-500 text-xs">{String(errors.tyGia.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Đơn vị quy đổi</label>
      <select {...register("donViQuyDoi")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
        {ISO_CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} - {c.name}</option>)}
      </select>
      {errors.donViQuyDoi && <span className="text-red-500 text-xs">{String(errors.donViQuyDoi.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Ngày áp dụng *</label>
      <input type="date" step="" {...register("ngayApDung")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.ngayApDung && <span className="text-red-500 text-xs">{String(errors.ngayApDung.message)}</span>}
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
        <button type="submit" form="ty-gia-tien-te-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}

