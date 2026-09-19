"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";
import Combobox from "@/components/ui/Combobox";

const schema = z.object({
  maLo: z.string().min(1, "Mã lô không được để trống"),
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
  soToKhai: z.string().optional(),
  soBookBill: z.string().optional(),
  soChi: z.string().optional(),
  hangTauId: z.coerce.number().optional().nullable(),
  cangNangId: z.coerce.number().optional().nullable(),
  cangHaId: z.coerce.number().optional().nullable(),
  daiLy: z.string().optional(),
  diemDongTraHang: z.string().optional(),
  loaiHang: z.string().min(1, "Phân loại Nhập/Xuất không được để trống"),
  ghiChu: z.string().optional(),
  isHangChiDinh: z.boolean().optional().default(false),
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
      isHangChiDinh: false,
    }
  });

  const selectedKhachHang = watch("maKhachHang");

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
        diemDongTraHang: initialData.diemDongTraHang || "",
        ghiChu: initialData.ghiChu || "",
        gioHenLay: initialData.gioHenLay || "",
        ngayKeoVe: initialData.ngayKeoVe ? new Date(initialData.ngayKeoVe).toISOString().split('T')[0] : "",
        soLuongCont20: initialData.soLuongCont20 || 0,
        soLuongCont40: initialData.soLuongCont40 || 0,
        soLuongCont45: initialData.soLuongCont45 || 0,
        soToKhai: initialData.soToKhai || "",
        soBookBill: initialData.soBookBill || "",
        soChi: initialData.soChi || "",
        hangTauId: initialData.hangTauId || null,
        cangNangId: initialData.cangNangId || null,
        cangHaId: initialData.cangHaId || null,
        daiLy: initialData.daiLy || "",
        isHangChiDinh: initialData.isHangChiDinh || false,
      });
    } else {
      reset();
    }
  }, [initialData, reset]);

  // Autofill address when customer changes (only for new creation or if they want to override)
  useEffect(() => {
    if (selectedKhachHang && !initialData?.diemDongTraHang) {
      const kh = khachHangs.find(k => k.value === selectedKhachHang);
      if (kh && kh.diaChi) {
        setValue("diemDongTraHang", kh.diaChi);
        setValue("tenKhachHang", kh.label);
      }
    }
  }, [selectedKhachHang, khachHangs, initialData, setValue]);

  if (!isOpen) return null;

  const onSubmit: any = async (data: any) => {
    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/lo-hang/${initialData.id}` : `/api/lo-hang`;
      const method = initialData ? "PATCH" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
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
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label}
      </label>
      <input
        type={type}
        {...register(name)}
        className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
        placeholder={placeholder || `Nhập ${label.toLowerCase()}...`}
      />
      {errors[name] && <p className="text-red-500 text-xs mt-1">{(errors[name] as any)?.message}</p>}
    </div>
  );

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title={initialData ? "Sửa lô hàng" : "Thêm lô hàng mới"} width="lg">
      <div className="p-6 overflow-y-auto">
        <form id="lohang-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Thông tin Lô hàng */}
          <div className="md:col-span-2 border-b pb-2 mb-2">
            <h3 className="text-md font-semibold text-green-700">Thông tin Lô hàng</h3>
          </div>
          {renderInput("maLo", "Mã lô (*)")}
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Khách hàng (*)
            </label>
            <Controller
              control={control}
              name="maKhachHang"
              render={({ field }) => (
                <select {...field} className="w-full px-3 py-2 border rounded-md" onChange={(e) => {
                  field.onChange(e.target.value);
                  const kh = khachHangs.find(k => k.value === e.target.value);
                  if (kh) setValue("tenKhachHang", kh.label);
                }}>
                  <option value="">Chọn khách hàng...</option>
                  {khachHangs.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
                </select>
              )}
            />
            {errors.maKhachHang && <p className="text-red-500 text-xs mt-1">{errors.maKhachHang.message as string}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Loại hàng (Nhập/Xuất)</label>
            <select {...register("loaiHang")} className="w-full px-3 py-2 border rounded-md">
              <option value="Nhap">Nhập</option>
              <option value="Xuat">Xuất</option>
              <option value="NoiDia">Nội địa</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phân loại (Lẻ/Khác)</label>
            <select {...register("loaiHangHoa")} className="w-full px-3 py-2 border rounded-md">
              <option value="le">Lẻ</option>
              <option value="khac">Khác</option>
            </select>
          </div>

          {renderInput("tenHangHoa", "Mô tả hàng hóa (*)")}
          {renderInput("gioHenLay", "Giờ hẹn lấy (VD: 8h, 13h30)")}
          {renderInput("ngayKeoVe", "Ngày lấy / Kéo về", "date")}
          
          <div className="md:col-span-2 grid grid-cols-3 gap-2">
            {renderInput("soLuongCont20", "SL Cont 20'", "number")}
            {renderInput("soLuongCont40", "SL Cont 40'", "number")}
            {renderInput("soLuongCont45", "SL Cont 45'", "number")}
          </div>

          {renderInput("soToKhai", "Số Tờ khai")}
          {renderInput("soBookBill", "Booking / Bill")}
          {renderInput("soChi", "Số chì")}
          {renderInput("daiLy", "Đại lý")}

          {/* Vận tải & Bãi */}
          
          <div className="md:col-span-2 mt-4 bg-yellow-50 p-3 rounded-md border border-yellow-200">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                {...register("isHangChiDinh")}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-800">Đánh dấu là Hàng chỉ định (Ưu tiên hiển thị nhóm riêng)</span>
            </label>
          </div>

          <div className="md:col-span-2 border-b pb-2 mb-2 mt-4">
            <h3 className="text-md font-semibold text-green-700">Thông tin Vận tải & Bãi</h3>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Loại Cont (*)</label>
            <select {...register("loaiCont")} className="w-full px-3 py-2 border rounded-md">
              {LOAI_CONT_OPTIONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hãng tàu</label>
            <Controller control={control} name="hangTauId" render={({ field }) => (
              <select {...field} className="w-full px-3 py-2 border rounded-md">
                <option value="">Chọn hãng tàu...</option>
                {hangTaus.map(h => <option key={h.value} value={h.value}>{h.label}</option>)}
              </select>
            )} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cảng nâng</label>
            <Controller control={control} name="cangNangId" render={({ field }) => (
              <select {...field} className="w-full px-3 py-2 border rounded-md">
                <option value="">Chọn cảng nâng...</option>
                {cangDepots.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            )} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cảng hạ / CFS</label>
            <Controller control={control} name="cangHaId" render={({ field }) => (
              <select {...field} className="w-full px-3 py-2 border rounded-md">
                <option value="">Chọn cảng hạ...</option>
                {cangDepots.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            )} />
          </div>

          <div className="md:col-span-2">
            {renderInput("diemDongTraHang", "Địa chỉ trả hàng")}
          </div>
          <div className="md:col-span-2">
            {renderInput("ghiChu", "Ghi chú")}
          </div>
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
          form="lohang-form"
          disabled={isSubmitting}
          className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition"
        >
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}

