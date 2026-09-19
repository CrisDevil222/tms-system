"use client";

import { useEffect, useState, useMemo } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { X, Check } from "lucide-react";
import clsx from "clsx";
import Combobox from "@/components/ui/Combobox";

const schema = z.object({
  doiTuong: z.string().min(1, "Vui lòng chọn đối tượng"),
  taiXeId: z.number().nullable().optional(),
  tenNguoiNhan: z.string().nullable().optional(),
  ngayTamUng: z.string().min(1, "Vui lòng chọn ngày"),
  soTien: z.number().min(0, "Số tiền không hợp lệ"),
  lyDo: z.string().nullable().optional(),
  trangThai: z.string().min(1, "Vui lòng chọn trạng thái"),
  soTienDaHoan: z.number().min(0).default(0),
  ngayHoanUng: z.string().nullable().optional(),
  ghiChu: z.string().nullable().optional(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

export default function TamUngFormModal({ isOpen, onClose, onSuccess, initialData }: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [taiXes, setTaiXes] = useState<any[]>([]);

  const { register, handleSubmit, control, reset, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      doiTuong: 'tai_xe',
      taiXeId: null,
      tenNguoiNhan: '',
      ngayTamUng: new Date().toISOString().split('T')[0],
      soTien: 0,
      lyDo: '',
      trangThai: 'chua_hoan_ung',
      soTienDaHoan: 0,
      ngayHoanUng: '',
      ghiChu: '',
    }
  });

  const doiTuong = watch('doiTuong');

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        reset({
          ...initialData,
          ngayTamUng: new Date(initialData.ngayTamUng).toISOString().split('T')[0],
          ngayHoanUng: initialData.ngayHoanUng ? new Date(initialData.ngayHoanUng).toISOString().split('T')[0] : '',
        });
      } else {
        reset({
          doiTuong: 'tai_xe',
          taiXeId: null,
          tenNguoiNhan: '',
          ngayTamUng: new Date().toISOString().split('T')[0],
          soTien: 0,
          lyDo: '',
          trangThai: 'chua_hoan_ung',
          soTienDaHoan: 0,
          ngayHoanUng: '',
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
      const url = initialData ? `/api/tam-ung/${initialData.id}` : "/api/tam-ung";
      const method = initialData ? "PATCH" : "POST";
      
      const payload = { ...data };
      if (payload.doiTuong !== 'tai_xe') {
        payload.taiXeId = null;
      } else {
        payload.tenNguoiNhan = null;
      }
      if (!payload.ngayHoanUng) delete payload.ngayHoanUng;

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
            {initialData ? "Sửa tạm ứng" : "Thêm tạm ứng mới"}
          </h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col overflow-hidden">
          <div className="p-6 overflow-y-auto flex-1">
            <div className="grid grid-cols-2 gap-6">
              
              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Đối tượng</label>
                <select 
                  {...register("doiTuong")}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="tai_xe">Tài xế</option>
                  <option value="nhan_vien">Nhân viên</option>
                  <option value="khac">Khác</option>
                </select>
              </div>

              {doiTuong === 'tai_xe' ? (
                <div className="col-span-2 sm:col-span-1 space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Tài xế</label>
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
                </div>
              ) : (
                <div className="col-span-2 sm:col-span-1 space-y-1.5">
                  <label className="text-sm font-medium text-gray-700">Người nhận</label>
                  <input
                    {...register("tenNguoiNhan")}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Nhập tên người nhận"
                  />
                </div>
              )}

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Ngày tạm ứng <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  {...register("ngayTamUng")}
                  className={clsx(
                    "w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500",
                    errors.ngayTamUng ? "border-red-500" : "border-gray-300"
                  )}
                />
                {errors.ngayTamUng && <p className="text-sm text-red-500">{errors.ngayTamUng.message}</p>}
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
                <label className="text-sm font-medium text-gray-700">Trạng thái</label>
                <select 
                  {...register("trangThai")}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="chua_hoan_ung">Chưa hoàn ứng</option>
                  <option value="mot_phan">Hoàn một phần</option>
                  <option value="da_hoan_ung">Đã hoàn ứng</option>
                </select>
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Số tiền đã hoàn</label>
                <input
                  type="number"
                  {...register("soTienDaHoan", { valueAsNumber: true })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="col-span-2 sm:col-span-1 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Ngày hoàn ứng</label>
                <input
                  type="date"
                  {...register("ngayHoanUng")}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div className="col-span-2 space-y-1.5">
                <label className="text-sm font-medium text-gray-700">Lý do</label>
                <textarea
                  {...register("lyDo")}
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



