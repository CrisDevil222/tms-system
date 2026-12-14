"use client";

import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const schema = z.object({
  maNhaThau: z.string().optional(),
  tenNhaThau: z.string().min(1, "Vui lòng nhập mã nhà thầu"),
  soDienThoai: z.string().optional(),
  diaChi: z.string().optional(),
  ghiChu: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function NhaThauFormModal({
  isOpen,
  onClose,
  initialData,
  onSuccess,
}: {
  isOpen: boolean;
  onClose: () => void;
  initialData: any;
  onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { maNhaThau: "", tenNhaThau: "", soDienThoai: "", diaChi: "", ghiChu: "" },
  });

  useEffect(() => {
    if (initialData) {
      reset({
        maNhaThau: initialData.maNhaThau || "",
        tenNhaThau: initialData.tenNhaThau || "",
        soDienThoai: initialData.soDienThoai || "",
        diaChi: initialData.diaChi || "",
        ghiChu: initialData.ghiChu || "",
      });
    } else {
      reset({ maNhaThau: "", tenNhaThau: "", soDienThoai: "", diaChi: "", ghiChu: "" });
    }
  }, [initialData, reset, isOpen]);

  if (!isOpen) return null;

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/nha-thau/${initialData.id}` : `/api/nha-thau`;
      const method = initialData ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (res.ok) {
        onSuccess();
        onClose();
      } else {
        const err = await res.json();
        alert(err.error || "Có lỗi xảy ra");
      }
    } catch {
      alert("Lỗi kết nối");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title={initialData ? "Cập nhật Nhà thầu" : "Thêm mới Nhà thầu"} width="md">
      <div className="p-6">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Tên nhà thầu</label>
          <input {...register("maNhaThau")} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-sm" placeholder="VD: CÔNG TY TNHH VẬN TẢI ..." />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Mã nhà thầu <span className="text-red-500">*</span>
            </label>
            <input {...register("tenNhaThau")} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-sm uppercase" placeholder="VD: VT 3T" />
            {errors.tenNhaThau && <p className="text-red-500 text-xs mt-1">{errors.tenNhaThau.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại</label>
            <input {...register("soDienThoai")} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-sm" placeholder="09xxxx" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Địa chỉ</label>
          <input {...register("diaChi")} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-sm" placeholder="Địa chỉ..." />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú</label>
          <textarea {...register("ghiChu")} rows={2} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 text-sm" placeholder="Ghi chú..." />
        </div>
        <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 mt-6">
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50">
            Hủy
          </button>
          <button type="submit" disabled={isSubmitting} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50">
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Lưu lại
          </button>
        </div>
      </form>
      </div>
    </FormModal>
  );
}
