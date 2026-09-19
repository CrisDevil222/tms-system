"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { X, Check } from "lucide-react";
import clsx from "clsx";
import Combobox from "@/components/ui/Combobox";

const schema = z.object({
  khachHangId: z.number().min(1, "Vui lòng chọn khách hàng"),
  loaiCongNo: z.string().min(1, "Vui lòng chọn loại công nợ"),
  soTien: z.number().min(0, "Số tiền không hợp lệ"),
  soTienDaThanhToan: z.number().min(0).default(0),
  ngayPhatSinh: z.string().min(1, "Vui lòng chọn ngày phát sinh"),
  hanThanhToan: z.string().nullable().optional(),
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

export default function CongNoFormModal({ isOpen, onClose, onSuccess, initialData }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [khachHangs, setKhachHangs] = useState<any[]>([]);

  const { register, handleSubmit, control, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      loaiCongNo: 'phai_thu',
      soTien: 0,
      soTienDaThanhToan: 0,
      ngayPhatSinh: new Date().toISOString().split('T')[0],
      hanThanhToan: '',
      trangThai: 'chua_thanh_toan',
      ghiChu: '',
    }
  });

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        reset({
          ...initialData,
          ngayPhatSinh: new Date(initialData.ngayPhatSinh).toISOString().split('T')[0],
          hanThanhToan: initialData.hanThanhToan ? new Date(initialData.hanThanhToan).toISOString().split('T')[0] : '',
        });
      } else {
        reset({
          loaiCongNo: 'phai_thu',
          soTien: 0,
          soTienDaThanhToan: 0,
          ngayPhatSinh: new Date().toISOString().split('T')[0],
          hanThanhToan: '',
          trangThai: 'chua_thanh_toan',
          ghiChu: '',
        });
      }
      fetchKhachHangs('');
    }
  }, [isOpen, initialData, reset]);

  const fetchKhachHangs = async (search: string = "") => {
    try {
      const res = await fetch(`/api/khach-hang?search=${search}&limit=50`);
      if (res.ok) {
        const data = await res.json();
        setKhachHangs(data.items || []);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const khachHangOptions = useMemo(() => {
    return khachHangs.map(kh => ({
      value: kh.id,
      label: `${kh.maKhachHang} - ${kh.tenKhachHang}`
    }));
  }, [khachHangs]);

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/cong-no/${initialData.id}` : "/api/cong-no";
      const method = initialData ? "PATCH" : "POST";
      
      const payload = { ...data };
      if (!payload.hanThanhToan) delete payload.hanThanhToan;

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
            {initialData ? "Sửa công nợ" : "Thêm công nợ mới"}
          </h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col overflow-hidden">
          <div className="p-6 overflow-y-auto flex-1">
            <div className="grid grid-cols-2 gap-6">
              
              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Khách hàng <span className="text-red-500">*</span></label>
                <Controller
                  name="khachHangId"
                  control={control}
                  render={({ field }) => (
                    <Combobox
                      options={khachHangOptions}
                      value={String(field.value || "")}
                      onChange={field.onChange}
                      onSearch={async (s) => { await fetchKhachHangs(s); return khachHangs; }}
                      placeholder="Chọn khách hàng..."
                    />
                  )}
                />
                {errors.khachHangId && <p className="text-sm text-red-500">{errors.khachHangId.message}</p>}
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Loại công nợ</label>
                <select 
                  {...register("loaiCongNo")}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="phai_thu">Phải thu</option>
                  <option value="phai_tra">Phải trả</option>
                </select>
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Ngày phát sinh <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  {...register("ngayPhatSinh")}
                  className={clsx(
                    "w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500",
                    errors.ngayPhatSinh ? "border-red-500" : "border-gray-300"
                  )}
                />
                {errors.ngayPhatSinh && <p className="text-sm text-red-500">{errors.ngayPhatSinh.message}</p>}
              </div>
              
              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Hạn thanh toán</label>
                <input
                  type="date"
                  {...register("hanThanhToan")}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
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
                <label className="text-sm font-medium text-gray-700">Đã thanh toán</label>
                <input
                  type="number"
                  {...register("soTienDaThanhToan", { valueAsNumber: true })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Trạng thái</label>
                <select 
                  {...register("trangThai")}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="chua_thanh_toan">Chưa thanh toán</option>
                  <option value="mot_phan">Thanh toán một phần</option>
                  <option value="da_thanh_toan">Đã thanh toán</option>
                </select>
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



