"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  maLo: z.string().optional(),
  maKhachHang: z.string().min(1, "Khách hàng không được để trống"),
  tenKhachHang: z.string().optional(),
  tenHangHoa: z.string().min(1, "Tên hàng hóa không được để trống"),
  loaiCont: z.string().min(1, "Loại cont không được để trống"),
  loaiHangHoa: z.string().optional(),
  gioHenLay: z.string().optional(),
  ngayKeoVe: z.string().optional().nullable().refine(val => {
    if (!val) return true;
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);
    return new Date(val) <= maxDate;
  }, { message: "Chỉ được tạo lô hàng trước tối đa 1 tháng so với ngày hiện tại" }),
  soLuongCont20: z.coerce.number().optional().default(0),
  soLuongCont40: z.coerce.number().optional().default(0),
  soLuongCont45: z.coerce.number().optional().default(0),
  soCong: z.coerce.number().optional().nullable(),
  soToKhai: z.string().optional(),
  soBookBill: z.string().optional(),
  soChi: z.string().optional(),
  hangTauId: z.coerce.number().optional().nullable(),
  cangNangInput: z.string().optional(),
  cangHaInput: z.string().optional(),
  daiLy: z.string().optional(),
  diemDongTraHang: z.string().optional(),
  loaiHang: z.string().min(1, "Phân loại Nhập/Xuất không được để trống"),
  loaiXeYeuCau: z.string().optional(),
  ghiChu: z.string().optional(),
  isHangChiDinh: z.boolean().optional().default(false),
  sdtLaiXeNhanh: z.string().optional(),
  giaCuocVanChuyen: z.coerce.number().optional().nullable(),
});

type FormData = z.infer<typeof schema>;

const LOAI_CONT_OPTIONS = [
  { value: "20DC", label: "20DC" },
  { value: "40DC", label: "40DC" },
  { value: "40HC", label: "40HC" },
  { value: "45HC", label: "45HC" },
  { value: "1.25T", label: "1.25T" },
  { value: "2.5T", label: "2.5T" },
  { value: "3.5T", label: "3.5T" },
  { value: "5T", label: "5T" },
  { value: "8T", label: "8T" },
  { value: "10T", label: "10T" },
  { value: "12T", label: "12T" },
  { value: "14T", label: "14T" },
  { value: "khac", label: "Khác" }
];

const GIO_GIAO_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const hh = String(i).padStart(2, "0");
  return { value: `${hh}h`, label: `${hh}h` };
});

export default function LoHangFormModal({ 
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
  const [khachHangs, setKhachHangs] = useState<any[]>([]);
  const [hangTaus, setHangTaus] = useState<any[]>([]);
  const [cangDepots, setCangDepots] = useState<any[]>([]);

  const { register, handleSubmit, formState: { errors }, reset, control, watch, setValue } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: {
      maLo: "",
      maKhachHang: "",
      tenKhachHang: "",
      tenHangHoa: "",
      loaiCont: "20DC",
      loaiHangHoa: "le",
      loaiHang: "Nhap",
      diemDongTraHang: "",
      ghiChu: "",
      soLuongCont20: 0,
      soLuongCont40: 0,
      soLuongCont45: 0,
      soCong: null,
      isHangChiDinh: false,
      cangNangInput: "",
      cangHaInput: "",
      loaiXeYeuCau: "",
      sdtLaiXeNhanh: ""
    }
  });

  useEffect(() => {
    if (isOpen) {
      // Fetch references
      fetch("/api/khach-hang").then(res => res.json()).then(res => {
        if (res.data) setKhachHangs(res.data.map((k:any) => ({ value: k.maKhachHang, label: k.tenKhachHang, diaChi: k.diaChi })));
      }).catch(() => {});

      fetch("/api/hang-tau").then(res => res.json()).then(res => {
        if (res.data) setHangTaus(res.data.map((k:any) => ({ value: k.id, label: k.tenHangTau })));
      }).catch(() => {});

      fetch("/api/cang-depot").then(res => res.json()).then(res => {
        if (res.data) setCangDepots(res.data.map((k:any) => ({ value: k.id, label: k.tenCang })));
      }).catch(() => {});
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      reset({
        maLo: initialData.maLo || "",
        maKhachHang: initialData.maKhachHang || "",
        tenKhachHang: initialData.tenKhachHang || "",
        tenHangHoa: initialData.tenHangHoa || "",
        loaiCont: initialData.loaiCont || "20DC",
        loaiHangHoa: initialData.loaiHangHoa || "le",
        loaiHang: initialData.loaiHang || "Nhap",
        gioHenLay: initialData.gioHenLay || "",
        ngayKeoVe: initialData.ngayKeoVe ? new Date(initialData.ngayKeoVe).toISOString().split('T')[0] : "",
        soLuongCont20: initialData.soLuongCont20 || 0,
        soLuongCont40: initialData.soLuongCont40 || 0,
        soLuongCont45: initialData.soLuongCont45 || 0,
        soCong: initialData.soCong || null,
        soToKhai: initialData.soToKhai || "",
        soBookBill: initialData.soBookBill || "",
        soChi: initialData.soChi || "",
        hangTauId: initialData.hangTauId || null,
        cangNangInput: initialData.cangNangText || initialData.cangNang?.tenCang || "",
        cangHaInput: initialData.cangHaText || initialData.cangHa?.tenCang || "",
        daiLy: initialData.daiLy || "",
        diemDongTraHang: initialData.diemDongTraHang || "",
        loaiXeYeuCau: initialData.loaiXeYeuCau || "",
        ghiChu: initialData.ghiChu || "",
        isHangChiDinh: initialData.isHangChiDinh || false,
        sdtLaiXeNhanh: initialData.sdtLaiXeNhanh || ""
      });
    } else {
      reset({
        maLo: "",
        maKhachHang: "",
        tenKhachHang: "",
        tenHangHoa: "",
        loaiCont: "20DC",
        loaiHangHoa: "le",
        loaiHang: "Nhap",
        gioHenLay: "",
        ngayKeoVe: "",
        soLuongCont20: 0,
        soLuongCont40: 0,
        soLuongCont45: 0,
        soCong: null,
        soToKhai: "",
        soBookBill: "",
        soChi: "",
        hangTauId: null,
        cangNangInput: "",
        cangHaInput: "",
        daiLy: "",
        diemDongTraHang: "",
        loaiXeYeuCau: "",
        ghiChu: "",
        isHangChiDinh: false,
        sdtLaiXeNhanh: ""
      });
    }
  }, [initialData, reset, isOpen]);

  if (!isOpen) return null;

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/lo-hang/${initialData.id}` : `/api/lo-hang`;
      const method = initialData ? "PATCH" : "POST";
      
      const payload: any = { ...data };
      
      const matchedCangNang = cangDepots.find(c => c.label.toLowerCase() === payload.cangNangInput?.toLowerCase()?.trim());
      if (matchedCangNang) {
        payload.cangNangId = matchedCangNang.value;
        payload.cangNangText = null;
      } else if (payload.cangNangInput) {
        payload.cangNangId = null;
        payload.cangNangText = payload.cangNangInput;
      }

      const matchedCangHa = cangDepots.find(c => c.label.toLowerCase() === payload.cangHaInput?.toLowerCase()?.trim());
      if (matchedCangHa) {
        payload.cangHaId = matchedCangHa.value;
        payload.cangHaText = null;
      } else if (payload.cangHaInput) {
        payload.cangHaId = null;
        payload.cangHaText = payload.cangHaInput;
      }
      
      delete payload.cangNangInput;
      delete payload.cangHaInput;
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      
      if (res.status === 403) {
        const json = await res.json();
        alert(json.error || "Bạn không có quyền thực hiện thao tác này");
        return;
      }
      
      if (res.ok) {
        onSuccess();
        onClose();
      } else {
        const result = await res.json();
        alert(result.error || "Có lỗi xảy ra");
      }
    } catch (error) {
      alert("Lỗi kết nối server");
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderInput = (name: string, label: string, type = "text", placeholder = "") => (
    <div>
      <label className="block text-xs font-medium text-gray-700 mb-0.5">
        {label}
      </label>
      <input
        type={type}
        {...register(name)}
        className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
        placeholder={placeholder || `Nhập ${label.toLowerCase()}...`}
        step={type === 'number' ? 'any' : undefined}
      />
      {errors[name] && <p className="text-red-500 text-[11px] mt-0.5">{(errors[name] as any)?.message}</p>}
    </div>
  );

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title={initialData ? "Sửa lô hàng" : "Thêm lô hàng mới"} width="xl">
      <div className="px-5 py-2.5">
        <form id="lohang-form" onSubmit={handleSubmit(onSubmit)}>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-2">
            
            {/* NHÓM 1: THÔNG TIN LÔ HÀNG */}
            <div className="col-span-full border-b pb-1">
              <h3 className="text-sm font-semibold text-green-700">Thông tin Lô hàng</h3>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Mã lô</label>
              <input
                type="text"
                value={initialData ? initialData.maLo : "(Sẽ tự động sinh)"}
                readOnly
                className="w-full h-8 px-2.5 py-1 text-sm border rounded-md bg-gray-100 text-gray-500 cursor-not-allowed"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Khách hàng (*)</label>
              <Controller
                control={control}
                name="maKhachHang"
                render={({ field }) => (
                  <select 
                    {...field} 
                    value={field.value ?? ""} 
                    className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500" 
                    onChange={(e) => {
                      field.onChange(e.target.value);
                      const kh = khachHangs.find(k => k.value === e.target.value);
                      if (kh) setValue("tenKhachHang", kh.label);
                    }}
                  >
                    <option value="">Chọn khách hàng...</option>
                    {khachHangs.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
                  </select>
                )}
              />
              {errors.maKhachHang && <p className="text-red-500 text-[11px] mt-0.5">{errors.maKhachHang.message as string}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Loại hàng</label>
              <select {...register("loaiHang")} className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="Nhap">Nhập</option>
                <option value="Xuat">Xuất</option>
                <option value="NoiDia">Nội địa</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Phân loại</label>
              <select {...register("loaiHangHoa")} className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="le">Lẻ</option>
                <option value="khac">Khác</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              {renderInput("tenHangHoa", "Mô tả hàng hóa (*)")}
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Giờ giao</label>
              <select
                {...register("gioHenLay")}
                className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
              >
                <option value="">-- Chọn giờ --</option>
                {GIO_GIAO_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
                {initialData?.gioHenLay &&
                  !GIO_GIAO_OPTIONS.some((o) => o.value === initialData.gioHenLay) && (
                    <option value={initialData.gioHenLay}>{initialData.gioHenLay}</option>
                  )}
              </select>
            </div>
            {renderInput("ngayKeoVe", "Ngày lấy / Kéo về", "date")}
            
            {/* Hàng số lượng cont & số công */}
            {renderInput("soLuongCont20", "SL Cont 20'", "number")}
            {renderInput("soLuongCont40", "SL Cont 40'", "number")}
            {renderInput("soLuongCont45", "SL Cont 45'", "number")}
            {renderInput("soCong", "Số công", "number")}

            {/* Hàng hồ sơ vận tải */}
            {renderInput("soToKhai", "Số Tờ khai")}
            {renderInput("soBookBill", "Booking / Bill")}
            {renderInput("soChi", "Số chì")}
            {renderInput("daiLy", "Đại lý")}

            {/* Checkbox hàng chỉ định */}
            <div className="col-span-full">
              <label className="w-full h-8 flex items-center space-x-2 cursor-pointer bg-yellow-50 px-2.5 rounded-md border border-yellow-200">
                <input
                  type="checkbox"
                  {...register("isHangChiDinh")}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-xs font-medium text-gray-800">Đánh dấu là Hàng chỉ định (Ưu tiên hiển thị nhóm riêng)</span>
              </label>
            </div>

            {/* NHÓM 2: THÔNG TIN VẬN TẢI & BÃI */}
            <div className="col-span-full border-b pb-1 mt-1">
              <h3 className="text-sm font-semibold text-green-700">Thông tin Vận tải &amp; Bãi</h3>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Loại Cont (*)</label>
              <select {...register("loaiCont")} className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500">
                {LOAI_CONT_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Loại xe</label>
              <select {...register("loaiXeYeuCau")} className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">Chọn loại xe...</option>
                <option value="xe_dau_keo">Xe đầu kéo</option>
                <option value="xe_tai">Xe tải</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Hãng tàu</label>
              <Controller control={control} name="hangTauId" render={({ field }) => (
                <select {...field} value={field.value ?? ""} className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="">Chọn hãng tàu...</option>
                  {hangTaus.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
                </select>
              )} />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Cảng nâng</label>
              <input list="cang-depots-list" {...register("cangNangInput")} className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="Nhập hoặc chọn..." />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-0.5">Cảng hạ / CFS</label>
              <input list="cang-depots-list" {...register("cangHaInput")} className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="Nhập hoặc chọn..." />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              {renderInput("diemDongTraHang", "Địa chỉ trả hàng")}
            </div>

            <div className="col-span-full">
              {renderInput("ghiChu", "Ghi chú")}
            </div>
          </div>

          <datalist id="cang-depots-list">
            {cangDepots.map(c => <option key={c.value} value={c.label} />)}
          </datalist>
        </form>
      </div>

      {/* FOOTER ĐÍNH ĐÁY VỚI PADDING NHỎ GỌN */}
      <div className="px-5 py-2 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition bg-white"
        >
          Hủy
        </button>
        <button
          type="submit"
          form="lohang-form"
          disabled={isSubmitting}
          className="px-6 py-1.5 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium text-sm shadow-sm transition"
        >
          {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}
