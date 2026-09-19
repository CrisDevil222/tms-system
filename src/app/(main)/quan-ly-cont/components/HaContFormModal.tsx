"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  thoiGianHaCont: z.string().min(1, "Thời gian không được trống"),
  diaDiemHaCont: z.string().min(1, "Địa điểm không được trống"),
});

export default function HaContFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: { thoiGianHaCont: "", diaDiemHaCont: "" }
  });

  useEffect(() => {
    reset({ thoiGianHaCont: "", diaDiemHaCont: "" });
  }, [isOpen, reset]);

  if (!isOpen || !initialData) return null;

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/lo-hang/${initialData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          thoiGianHaCont: new Date(data.thoiGianHaCont).toISOString(),
          diaDiemHaCont: data.diaDiemHaCont,
          trangThai: "cat_mooc_ha_cont",
          ghiChu: "Đã cắt mooc, hạ cont"
        })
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
      title={`Cắt mooc, hạ CONT: ${initialData.maLo}`}
    >
        <div className="p-6">
          <form id="hacont-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Thời gian hạ CONT *</label>
              <input type="datetime-local" {...register("thoiGianHaCont")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
              {errors.thoiGianHaCont && <span className="text-red-500 text-xs">{String(errors.thoiGianHaCont.message)}</span>}
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Địa điểm hạ CONT *</label>
              <input {...register("diaDiemHaCont")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
              {errors.diaDiemHaCont && <span className="text-red-500 text-xs">{String(errors.diaDiemHaCont.message)}</span>}
            </div>
          </form>
        </div>

        <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">Hủy</button>
          <button type="submit" form="hacont-form" disabled={isSubmitting} className="px-6 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
            {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
            {isSubmitting ? "Đang xử lý..." : "Xác nhận"}
          </button>
        </div>
    </FormModal>
  );
}

