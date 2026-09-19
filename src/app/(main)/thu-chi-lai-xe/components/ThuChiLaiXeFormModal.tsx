"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { X, Check } from "lucide-react";
import clsx from "clsx";
import Combobox from "@/components/ui/Combobox";

const schema = z.object({
  taiXeId: z.number().min(1, "Vui lòng chọn tài xế"),
  loai: z.string().min(1, "Vui lòng chọn loại"),
  soTien: z.number().min(0, "Số tiền không hợp lệ"),
  ngay: z.string().min(1, "Vui lòng chọn ngày"),
  noiDung: z.string().nullable().optional(),
  ghiChu: z.string().nullable().optional(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

export default function ThuChiLaiXeFormModal({ isOpen, onClose, onSuccess, initialData }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [taiXes, setTaiXes] = useState<any[]>([]);

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      loai: 'thu',
      soTien: 0,
      ngay: new Date().toISOString().split('T')[0],
      noiDung: '',
      ghiChu: '',
    }
  });

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        reset({
          ...initialData,
          ngay: new Date(initialData.ngay).toISOString().split('T')[0],
        });
      } else {
        reset({
          loai: 'thu',
          soTien: 0,
          ngay: new Date().toISOString().split('T')[0],
          noiDung: '',
          ghiChu: '',
        });
      }
      fetchTaiXes('');
    }
  }, [isOpen, initialData, reset]);

  const fetchTaiXes = async (search: string = "") => {
    try {
      const res = await fetch(`/api/tai-xe?search=${search}&limit=50`);
      if (res.ok) {
        const data = await res.json();
        setTaiXes(data.items || []);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const taiXeOptions = useMemo(() => {
    return taiXes.map(tx => ({
      value: tx.id,
      label: `${tx.hoTen} ${tx.soDienThoai ? ` - ${tx.soDienThoai}` : ''}`
    }));
  }, [taiXes]);

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/thu-chi-lai-xe/${initialData.id}` : "/api/thu-chi-lai-xe";
      const method = initialData ? "PATCH" : "POST";
      
      const payload = { ...data };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        onSuccess();
        onClose();
      } else {
        alert("Có lỗi xảy ra");
      }
    } catch (error) {
      console.error(error);
      alert("Lỗi kết nối");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">
            {initialData ? "Sửa thu chi lái xe" : "Thêm thu chi mới"}
          </h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col overflow-hidden">
          <div className="p-6 overflow-y-auto flex-1">
            <div className="grid grid-cols-2 gap-6">
              
              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Tài xế <span className="text-red-500">*</span></label>
                <Controller
                  name="taiXeId"
                  control={control}
                  render={({ field }) => (
                    <Combobox
                      options={taiXeOptions}
                      value={String(field.value || "")}
                      onChange={field.onChange}
                      onSearch={async (s) => { await fetchTaiXes(s); return taiXes; }}
                      placeholder="Chọn tài xế..."
                    />
                  )}
                />
                {errors.taiXeId && <p className="text-sm text-red-500">{errors.taiXeId.message}</p>}
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Loại</label>
                <select 
                  {...register("loai")}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="thu">Thu</option>
                  <option value="chi">Chi</option>
                </select>
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Số tiền <span className="text-red-500">*</span></label>
                <input
                  type="number"
                  {...register("soTien", { valueAsNumber: true })}
                  className={clsx(
                    "w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500",
                    errors.soTien ? "border-red-500" : "border-gray-300"
                  )}
                />
                {errors.soTien && <p className="text-sm text-red-500">{errors.soTien.message}</p>}
              </div>
              
              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Ngày <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  {...register("ngay")}
                  className={clsx(
                    "w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500",
                    errors.ngay ? "border-red-500" : "border-gray-300"
                  )}
                />
                {errors.ngay && <p className="text-sm text-red-500">{errors.ngay.message}</p>}
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Nội dung</label>
                <textarea
                  {...register("noiDung")}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Ghi chú</label>
                <textarea
                  {...register("ghiChu")}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

            </div>
          </div>

          <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-3 rounded-b-xl">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow"
            >
              <Check className="w-4 h-4" />
              {isSubmitting ? "Đang xử lý..." : (initialData ? "Cập nhật" : "Thêm mới")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}


