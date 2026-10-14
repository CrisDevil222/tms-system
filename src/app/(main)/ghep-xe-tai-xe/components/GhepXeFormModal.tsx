"use client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Save, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  xeId: z.coerce.number().min(1, "Bắt buộc chọn Xe"),
  romoocId: z.coerce.number().optional().nullable(),
  taiXeId: z.coerce.number().optional().nullable(),
  ghiChu: z.string().optional(),
});

export default function GhepXeFormModal({ 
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
  const [listXe, setListXe] = useState<any[]>([]);
  const [listRoMooc, setListRoMooc] = useState<any[]>([]);
  const [listTaiXe, setListTaiXe] = useState<any[]>([]);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: { xeId: undefined, romoocId: undefined, taiXeId: undefined, ghiChu: "" }
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/xe").then(r => r.json()),
      fetch("/api/ro-mooc").then(r => r.json()),
      fetch("/api/tai-xe").then(r => r.json())
    ]).then(([xeRes, moocRes, txRes]) => {
      if (xeRes.data) setListXe(xeRes.data);
      if (moocRes.data) setListRoMooc(moocRes.data);
      if (txRes.data) setListTaiXe(txRes.data);
    });
  }, []);

  useEffect(() => {
    if (initialData) {
      reset({
        xeId: initialData.xeId,
        romoocId: initialData.romoocId || undefined,
        taiXeId: initialData.taiXeId || undefined,
        ghiChu: initialData.ghiChu || ""
      });
    } else {
      reset({ xeId: undefined, romoocId: undefined, taiXeId: undefined, ghiChu: "" });
    }
  }, [initialData, reset]);

  if (!isOpen) return null;

  const onSubmit: any = async (data: any) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/ghep-xe-tai-xe/${initialData.id}` : `/api/ghep-xe-tai-xe`;
      const method = initialData ? "PATCH" : "POST";
      
      const payload = {
         ...data,
         romoocId: isNaN(data.romoocId) || !data.romoocId ? null : data.romoocId,
         taiXeId: isNaN(data.taiXeId) || !data.taiXeId ? null : data.taiXeId,
      };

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
      alert("Lỗi kết nối máy chủ");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title={initialData ? "Sửa ghép xe" : "Thêm ghép mới"} width="md">
      <div className="p-6 overflow-y-auto">
        <form id="ghep-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Xe *</label>
            <select 
              {...register("xeId")} 
              disabled={!!initialData} 
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 bg-white disabled:bg-gray-100"
            >
              <option value="">-- Chọn xe --</option>
              {listXe.map(x => <option key={x.id} value={x.id}>{x.bienSoXe}</option>)}
            </select>
            {errors.xeId && <span className="text-red-500 text-xs">{String(errors.xeId.message)}</span>}
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Rơ-moóc</label>
            <select {...register("romoocId")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 bg-white">
              <option value="">-- Không ghép --</option>
              {listRoMooc.map(r => <option key={r.id} value={r.id}>{r.bienSoRoMooc}</option>)}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Tài xế phụ trách</label>
            <select {...register("taiXeId")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 bg-white">
              <option value="">-- Không ghép --</option>
              {listTaiXe.map(t => <option key={t.id} value={t.id}>{t.hoTen} - {t.soDienThoai}</option>)}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Ghi chú</label>
            <textarea {...register("ghiChu")} rows={2} className="w-full px-3 py-2 border rounded-lg focus:ring-2 resize-none" placeholder="Nhập ghi chú nếu có..."></textarea>
          </div>
        </form>
      </div>
      <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">
          Hủy
        </button>
        <button type="submit" form="ghep-form" disabled={isSubmitting} className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}
