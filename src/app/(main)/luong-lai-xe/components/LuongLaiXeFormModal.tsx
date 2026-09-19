"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { X, Check, Calculator } from "lucide-react";
import clsx from "clsx";
import Combobox from "@/components/ui/Combobox";

const schema = z.object({
  taiXeId: z.number().min(1, "Vui lòng chọn tài xế"),
  thangLuong: z.string().regex(/^\d{2}-\d{4}$/, "Tháng lương phải có định dạng MM-YYYY (VD: 09-2026)"),
  luongCoBan: z.number().min(0).default(0),
  tongThu: z.number().min(0).default(0),
  tongChi: z.number().min(0).default(0),
  tamUngTruLuong: z.number().min(0).default(0),
  thucLinh: z.number().default(0),
  ngayThanhToan: z.string().nullable().optional(),
  trangThai: z.string().min(1, "Vui lòng chọn trạng thái"),
  ghiChu: z.string().nullable().optional(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

export default function LuongLaiXeFormModal({ isOpen, onClose, onSuccess, initialData }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [taiXes, setTaiXes] = useState<any[]>([]);

  const { register, handleSubmit, control, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      thangLuong: `${String(new Date().getMonth() + 1).padStart(2, '0')}-${new Date().getFullYear()}`,
      luongCoBan: 0,
      tongThu: 0,
      tongChi: 0,
      tamUngTruLuong: 0,
      thucLinh: 0,
      ngayThanhToan: '',
      trangThai: 'chua_thanh_toan',
      ghiChu: '',
    }
  });

  const taiXeId = watch("taiXeId");
  const thangLuong = watch("thangLuong");
  const luongCoBan = watch("luongCoBan");
  const tongThu = watch("tongThu");
  const tongChi = watch("tongChi");
  const tamUngTruLuong = watch("tamUngTruLuong");

  useEffect(() => {
    // Tự động tính thực lĩnh khi các trường thay đổi
    const thuc = (luongCoBan || 0) + (tongThu || 0) - (tongChi || 0) - (tamUngTruLuong || 0);
    setValue("thucLinh", thuc);
  }, [luongCoBan, tongThu, tongChi, tamUngTruLuong, setValue]);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        reset({
          ...initialData,
          ngayThanhToan: initialData.ngayThanhToan ? new Date(initialData.ngayThanhToan).toISOString().split('T')[0] : '',
        });
      } else {
        reset({
          thangLuong: `${String(new Date().getMonth() + 1).padStart(2, '0')}-${new Date().getFullYear()}`,
          luongCoBan: 0,
          tongThu: 0,
          tongChi: 0,
          tamUngTruLuong: 0,
          thucLinh: 0,
          ngayThanhToan: '',
          trangThai: 'chua_thanh_toan',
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

  const handleCalculate = async () => {
    if (!taiXeId || !thangLuong) {
      alert("Vui lòng chọn tài xế và nhập tháng lương trước khi tính");
      return;
    }
    
    setIsCalculating(true);
    try {
      const res = await fetch('/api/luong-lai-xe', {
        method: 'POST',
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tinhTuThuChi: true,
          taiXeId,
          thangLuong,
          luongCoBan,
          tamUngTruLuong
        })
      });
      
      if (res.ok) {
        const data = await res.json();
        setValue("tongThu", data.tongThu);
        setValue("tongChi", data.tongChi);
        setValue("thucLinh", data.thucLinh);
      } else {
        alert("Lỗi khi tính toán");
      }
    } catch (error) {
      console.error(error);
      alert("Lỗi kết nối");
    } finally {
      setIsCalculating(false);
    }
  };

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/luong-lai-xe/${initialData.id}` : "/api/luong-lai-xe";
      const method = initialData ? "PATCH" : "POST";
      
      const payload = { ...data };
      if (!payload.ngayThanhToan) delete payload.ngayThanhToan;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        onSuccess();
        onClose();
      } else {
        const errorData = await res.json();
        alert(errorData.error || "Có lỗi xảy ra");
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
            {initialData ? "Sửa lương lái xe" : "Thêm bảng lương mới"}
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
                      disabled={!!initialData} // Không cho đổi tài xế khi sửa
                    />
                  )}
                />
                {errors.taiXeId && <p className="text-sm text-red-500">{errors.taiXeId.message}</p>}
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Tháng lương (MM-YYYY) <span className="text-red-500">*</span></label>
                <input
                  {...register("thangLuong")}
                  placeholder="VD: 09-2026"
                  disabled={!!initialData} // Không cho đổi tháng khi sửa
                  className={clsx(
                    "w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500",
                    errors.thangLuong ? "border-red-500" : "border-gray-300",
                    initialData && "bg-gray-100 cursor-not-allowed"
                  )}
                />
                {errors.thangLuong && <p className="text-sm text-red-500">{errors.thangLuong.message}</p>}
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Lương cơ bản</label>
                <input
                  type="number"
                  {...register("luongCoBan", { valueAsNumber: true })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Tạm ứng trừ lương</label>
                <input
                  type="number"
                  {...register("tamUngTruLuong", { valueAsNumber: true })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="col-span-2 p-4 bg-blue-50 border border-blue-100 rounded-lg space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-blue-900">Chi tiết Thu/Chi trong tháng</h3>
                  <button
                    type="button"
                    onClick={handleCalculate}
                    disabled={isCalculating}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-blue-700 bg-blue-100 hover:bg-blue-200 rounded-md transition-colors disabled:opacity-50"
                  >
                    <Calculator className="w-4 h-4" />
                    {isCalculating ? "Đang tính..." : "Tính từ Thu/Chi"}
                  </button>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-blue-900">Tổng thu</label>
                    <input
                      type="number"
                      {...register("tongThu", { valueAsNumber: true })}
                      className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-blue-900">Tổng chi</label>
                    <input
                      type="number"
                      {...register("tongChi", { valueAsNumber: true })}
                      className="w-full px-3 py-2 border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Thực lĩnh</label>
                <input
                  type="number"
                  {...register("thucLinh", { valueAsNumber: true })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 font-bold text-blue-600 focus:outline-none"
                  readOnly
                />
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Trạng thái thanh toán</label>
                <select 
                  {...register("trangThai")}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="chua_thanh_toan">Chưa thanh toán</option>
                  <option value="da_thanh_toan">Đã thanh toán</option>
                </select>
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Ngày thanh toán</label>
                <input
                  type="date"
                  {...register("ngayThanhToan")}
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



