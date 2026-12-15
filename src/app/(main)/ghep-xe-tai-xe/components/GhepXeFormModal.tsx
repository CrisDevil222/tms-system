"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Save, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import FormModal from "@/components/ui/FormModal";
import SearchableSelect from "@/components/ui/SearchableSelect";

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
  onSuccess,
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

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: { xeId: undefined, romoocId: undefined, taiXeId: undefined, ghiChu: "" },
  });

  useEffect(() => {
    if (!isOpen) return;
    Promise.all([
      fetch("/api/xe").then((r) => r.json()),
      fetch("/api/ro-mooc").then((r) => r.json()),
      fetch("/api/tai-xe").then((r) => r.json()),
    ])
      .then(([xeRes, moocRes, txRes]) => {
        if (xeRes.data) setListXe(xeRes.data);
        if (moocRes.data) setListRoMooc(moocRes.data);
        if (txRes.data) setListTaiXe(txRes.data);
      })
      .catch(() => {});
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      reset({
        xeId: initialData.xeId || undefined,
        romoocId: initialData.romoocId || undefined,
        taiXeId: initialData.taiXeId || undefined,
        ghiChu: initialData.ghiChu || "",
      });
    } else {
      reset({ xeId: undefined, romoocId: undefined, taiXeId: undefined, ghiChu: "" });
    }
  }, [initialData, reset, isOpen]);

  if (!isOpen) return null;

  const onSubmit: any = async (data: any) => {
    setIsSubmitting(true);
    try {
      const hasId = Boolean(initialData?.id);
      const url = hasId ? `/api/ghep-xe-tai-xe/${initialData.id}` : `/api/ghep-xe-tai-xe`;
      const method = hasId ? "PATCH" : "POST";

      const payload = {
        xeId: Number(data.xeId),
        romoocId: !data.romoocId || Number.isNaN(Number(data.romoocId)) ? null : Number(data.romoocId),
        taiXeId: !data.taiXeId || Number.isNaN(Number(data.taiXeId)) ? null : Number(data.taiXeId),
        ghiChu: data.ghiChu || "",
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        onSuccess();
        onClose();
      } else {
        const err = await res.json();
        alert(err.error || "Có lỗi xảy ra");
      }
    } catch {
      alert("Lỗi kết nối máy chủ");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title={initialData ? "Sửa ghép xe" : "Thêm ghép mới"} width="md">
      <div className="p-6 overflow-y-auto">
        <form id="ghep-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="relative z-[65]">
            <label className="block text-sm font-medium mb-1">Xe *</label>
            <Controller
              control={control}
              name="xeId"
              render={({ field }) => (
                <SearchableSelect
                  options={listXe.map((x) => ({ value: String(x.id), label: x.bienSoXe }))}
                  value={field.value ? String(field.value) : ""}
                  onChange={(val) => field.onChange(val ? Number(val) : undefined)}
                  disabled={!!initialData}
                  placeholder="-- Chọn xe --"
                  emptyOptionLabel="-- Chọn xe --"
                  searchPlaceholder="Gõ biển số xe để tìm..."
                  className="px-3 py-2 h-10 text-sm"
                />
              )}
            />
            {errors.xeId && <span className="text-red-500 text-xs">{String(errors.xeId.message)}</span>}
          </div>

          <div className="relative z-[64]">
            <label className="block text-sm font-medium mb-1">Rơ-moóc</label>
            <Controller
              control={control}
              name="romoocId"
              render={({ field }) => (
                <SearchableSelect
                  options={listRoMooc.map((r) => ({ value: String(r.id), label: r.bienSoRoMooc }))}
                  value={field.value ? String(field.value) : ""}
                  onChange={(val) => field.onChange(val ? Number(val) : null)}
                  placeholder="-- Không ghép --"
                  emptyOptionLabel="-- Không ghép --"
                  searchPlaceholder="Gõ biển số rơ-moóc..."
                  className="px-3 py-2 h-10 text-sm"
                />
              )}
            />
          </div>

          <div className="relative z-[63]">
            <label className="block text-sm font-medium mb-1">Tài xế phụ trách</label>
            <Controller
              control={control}
              name="taiXeId"
              render={({ field }) => (
                <SearchableSelect
                  options={listTaiXe.map((t) => ({
                    value: String(t.id),
                    label: t.soDienThoai ? `${t.hoTen} - ${t.soDienThoai}` : t.hoTen,
                  }))}
                  value={field.value ? String(field.value) : ""}
                  onChange={(val) => field.onChange(val ? Number(val) : null)}
                  placeholder="-- Không ghép --"
                  emptyOptionLabel="-- Không ghép --"
                  searchPlaceholder="Gõ tên hoặc SĐT tài xế..."
                  className="px-3 py-2 h-10 text-sm"
                />
              )}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Ghi chú</label>
            <textarea
              {...register("ghiChu")}
              rows={2}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 resize-none text-sm"
              placeholder="Nhập ghi chú nếu có..."
            ></textarea>
          </div>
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
          form="ghep-form"
          disabled={isSubmitting}
          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg flex items-center font-medium shadow-sm transition"
        >
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}
