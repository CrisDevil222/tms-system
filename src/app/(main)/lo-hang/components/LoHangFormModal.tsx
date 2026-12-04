"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useMemo, useRef, useState } from "react";
import { Save, Loader2, AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";
import clsx from "clsx";

const schema = z.object({
  maLo: z.string().optional(),
  maKhachHang: z.string().min(1, "Khách hàng không được để trống"),
  tenKhachHang: z.string().optional(),
  tenHangHoa: z.string().min(1, "Tên hàng hóa không được để trống"),
  loaiCont: z.string().optional(),
  loaiHangHoa: z.string().optional(),
  gioHenLay: z.string().optional(),
  ngayKeoVe: z.string().optional().nullable().refine(val => {
    if (!val) return true;
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + 30);
    return new Date(val) <= maxDate;
  }, { message: "Chỉ được tạo lô hàng trước tối đa 1 tháng so với ngày hiện tại" }),
  soToKhai: z.string().optional(),
  soBookBill: z.string().optional(),
  soChi: z.string().optional(),
  hangTauId: z.union([z.coerce.number(), z.literal(""), z.null(), z.undefined()]),
  cangNangInput: z.string().optional(),
  cangHaInput: z.string().optional(),
  daiLy: z.string().optional(),
  diemDongTraHang: z.string().optional(),
  loaiHang: z.string().min(1, "Phân loại Nhập/Xuất không được để trống"),
  loaiXeYeuCau: z.string().optional(),
  ghiChu: z.string().optional(),
  isHangChiDinh: z.boolean().optional().default(false),
  sdtLaiXeNhanh: z.string().optional(),
  giaCuocVanChuyen: z.union([z.coerce.number(), z.literal(""), z.null(), z.undefined()]),
});

type FormData = z.infer<typeof schema>;

const PRESET_LOAI_XE_CONT = [
  "20DC",
  "40DC",
  "40HC",
  "45HC",
  "1.25T",
  "2.5T",
  "3.5T",
  "5T",
  "8T",
  "10T",
  "12T",
  "14T",
];

const GIO_GIAO_OPTIONS = Array.from({ length: 24 }, (_, i) => {
  const hh = String(i).padStart(2, "0");
  return { value: `${hh}h`, label: `${hh}h` };
});

function getTodayLocalYMD(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface CustomTransportRow {
  id: number;
  loaiCont: string;
  soLuong: string;
}

export default function LoHangFormModal({
  isOpen,
  onClose,
  initialData,
  onSuccess,
  requireDateChange = false,
  originalNgayKeoVe = "",
}: {
  isOpen: boolean;
  onClose: () => void;
  initialData: any;
  onSuccess: () => void;
  requireDateChange?: boolean;
  originalNgayKeoVe?: string;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [khachHangs, setKhachHangs] = useState<any[]>([]);
  const [hangTaus, setHangTaus] = useState<any[]>([]);
  const [cangDepots, setCangDepots] = useState<any[]>([]);

  // 2-column transport table states (Create mode)
  const [presetQuantities, setPresetQuantities] = useState<Record<string, string>>({});
  const nextCustomIdRef = useRef(2);
  const [customRows, setCustomRows] = useState<CustomTransportRow[]>([
    { id: 1, loaiCont: "", soLuong: "" },
  ]);
  const [transportError, setTransportError] = useState<string>("");
  const [formErrorSummary, setFormErrorSummary] = useState<string>("");

  // Edit mode transport state
  const [editLoaiContSelect, setEditLoaiContSelect] = useState<string>("20DC");
  const [editCustomLoaiCont, setEditCustomLoaiCont] = useState<string>("");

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
      isHangChiDinh: false,
      cangNangInput: "",
      cangHaInput: "",
      loaiXeYeuCau: "",
      sdtLaiXeNhanh: ""
    }
  });

  const watchedNgayKeoVe = watch("ngayKeoVe") || "";
  const isDateUnchanged = Boolean(
    requireDateChange && (!watchedNgayKeoVe || watchedNgayKeoVe === (originalNgayKeoVe || ""))
  );

  useEffect(() => {
    if (isOpen) {
      fetch("/api/khach-hang").then(res => res.json()).then(res => {
        if (res.data) setKhachHangs(res.data.map((k: any) => ({ value: k.maKhachHang, label: k.tenKhachHang, diaChi: k.diaChi })));
      }).catch(() => {});

      fetch("/api/hang-tau").then(res => res.json()).then(res => {
        if (res.data) setHangTaus(res.data.map((k: any) => ({ value: k.id, label: k.tenHangTau })));
      }).catch(() => {});

      fetch("/api/cang-depot").then(res => res.json()).then(res => {
        if (res.data) setCangDepots(res.data.map((k: any) => ({ value: k.id, label: k.tenCang })));
      }).catch(() => {});
    }
  }, [isOpen]);

  useEffect(() => {
    setTransportError("");
    setFormErrorSummary("");
    if (initialData) {
      const sanitizedGhiChu =
        initialData.ghiChu === "Đã cập nhật gán xe qua Điều xe" ? "" : (initialData.ghiChu || "");
      const existingLoaiCont = (initialData.loaiCont || "").trim();

      if (existingLoaiCont && !PRESET_LOAI_XE_CONT.includes(existingLoaiCont)) {
        setEditLoaiContSelect("__custom__");
        setEditCustomLoaiCont(existingLoaiCont);
      } else {
        setEditLoaiContSelect(existingLoaiCont || "20DC");
        setEditCustomLoaiCont("");
      }

      reset({
        maLo: initialData.maLo || "",
        maKhachHang: initialData.maKhachHang || "",
        tenKhachHang: initialData.tenKhachHang || "",
        tenHangHoa: initialData.tenHangHoa || "",
        loaiCont: existingLoaiCont || "20DC",
        loaiHangHoa: initialData.loaiHangHoa || "le",
        loaiHang: initialData.loaiHang || "Nhap",
        gioHenLay: initialData.gioHenLay || "",
        ngayKeoVe: initialData.ngayKeoVe ? new Date(initialData.ngayKeoVe).toISOString().split('T')[0] : "",
        soToKhai: initialData.soToKhai || "",
        soBookBill: initialData.soBookBill || "",
        soChi: initialData.soChi || "",
        hangTauId: initialData.hangTauId || null,
        cangNangInput: initialData.cangNangText || initialData.cangNang?.tenCang || "",
        cangHaInput: initialData.cangHaText || initialData.cangHa?.tenCang || "",
        daiLy: initialData.daiLy || "",
        diemDongTraHang: initialData.diemDongTraHang || "",
        loaiXeYeuCau: initialData.loaiXeYeuCau || "",
        ghiChu: sanitizedGhiChu,
        isHangChiDinh: initialData.isHangChiDinh || false,
        sdtLaiXeNhanh: initialData.sdtLaiXeNhanh || ""
      });
    } else {
      setPresetQuantities({});
      nextCustomIdRef.current = 2;
      setCustomRows([{ id: 1, loaiCont: "", soLuong: "" }]);
      setEditLoaiContSelect("20DC");
      setEditCustomLoaiCont("");

      reset({
        maLo: "",
        maKhachHang: "",
        tenKhachHang: "",
        tenHangHoa: "",
        loaiCont: "",
        loaiHangHoa: "le",
        loaiHang: "Nhap",
        gioHenLay: "",
        ngayKeoVe: getTodayLocalYMD(),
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

  const totalOrdersToCreate = useMemo(() => {
    let total = 0;
    for (const type of PRESET_LOAI_XE_CONT) {
      const qty = parseInt(presetQuantities[type] || "", 10);
      if (!Number.isNaN(qty) && qty > 0) total += qty;
    }
    for (const row of customRows) {
      if (row.loaiCont.trim()) {
        const qty = parseInt(row.soLuong || "", 10);
        if (!Number.isNaN(qty) && qty > 0) total += qty;
      }
    }
    return total;
  }, [presetQuantities, customRows]);

  if (!isOpen) return null;

  const sanitizeNaturalNumber = (val: string) => val.replace(/[^0-9]/g, "");

  const handlePresetQtyChange = (type: string, rawVal: string) => {
    setTransportError("");
    const cleaned = sanitizeNaturalNumber(rawVal);
    setPresetQuantities(prev => ({ ...prev, [type]: cleaned }));
  };

  const handleCustomRowChange = (id: number, field: "loaiCont" | "soLuong", rawVal: string) => {
    setTransportError("");
    const val = field === "soLuong" ? sanitizeNaturalNumber(rawVal) : rawVal;

    setCustomRows(prev => {
      const updated = prev.map(r => (r.id === id ? { ...r, [field]: val } : r));
      const last = updated[updated.length - 1];
      if (last && (last.loaiCont.trim() !== "" || last.soLuong !== "")) {
        updated.push({ id: nextCustomIdRef.current++, loaiCont: "", soLuong: "" });
      }
      return updated;
    });
  };

  const handleRemoveCustomRow = (id: number) => {
    setCustomRows(prev => {
      if (prev.length <= 1) return [{ id: nextCustomIdRef.current++, loaiCont: "", soLuong: "" }];
      const filtered = prev.filter(r => r.id !== id);
      const last = filtered[filtered.length - 1];
      if (!last || last.loaiCont.trim() !== "" || last.soLuong !== "") {
        filtered.push({ id: nextCustomIdRef.current++, loaiCont: "", soLuong: "" });
      }
      return filtered;
    });
  };

  const onInvalid = (fieldErrors: Record<string, any>) => {
    const messages = Object.values(fieldErrors)
      .map((err: any) => err?.message)
      .filter((msg): msg is string => typeof msg === "string" && msg.length > 0);
    setFormErrorSummary(
      messages.length > 0
        ? messages.join(" • ")
        : "Vui lòng kiểm tra lại các trường thông tin bắt buộc."
    );
  };

  const onSubmit = async (data: FormData) => {
    setFormErrorSummary("");
    if (isDateUnchanged) return;

    const payload: any = { ...data };

    if (!initialData) {
      const transportItems: { loaiCont: string; soLuong: number }[] = [];

      for (const type of PRESET_LOAI_XE_CONT) {
        const qty = parseInt(presetQuantities[type] || "", 10);
        if (!Number.isNaN(qty) && qty > 0) {
          transportItems.push({ loaiCont: type, soLuong: qty });
        }
      }

      for (const row of customRows) {
        const name = row.loaiCont.trim();
        const qty = parseInt(row.soLuong || "", 10);
        if (!name && !Number.isNaN(qty) && qty > 0) {
          setTransportError("Vui lòng nhập tên loại xe/cont cho dòng tự do đã điền số lượng.");
          return;
        }
        if (name && !Number.isNaN(qty) && qty > 0) {
          transportItems.push({ loaiCont: name, soLuong: qty });
        }
      }

      if (transportItems.length === 0) {
        setTransportError("Vui lòng nhập số lượng (>= 1) cho ít nhất một loại xe/cont trong bảng Thông tin Vận tải.");
        return;
      }

      payload.transportItems = transportItems;
      payload.loaiCont = transportItems[0].loaiCont;
    } else {
      const effectiveLoaiCont =
        editLoaiContSelect === "__custom__" ? editCustomLoaiCont.trim() : editLoaiContSelect.trim();
      if (!effectiveLoaiCont) {
        setTransportError("Vui lòng nhập hoặc chọn loại xe/cont.");
        return;
      }
      payload.loaiCont = effectiveLoaiCont;
    }

    setIsSubmitting(true);
    try {
      const url = initialData ? `/api/lo-hang/${initialData.id}` : `/api/lo-hang`;
      const method = initialData ? "PATCH" : "POST";

      const cangNangTrimmed = (payload.cangNangInput || "").trim();
      if (!cangNangTrimmed) {
        payload.cangNangId = null;
        payload.cangNangText = null;
      } else {
        const matchedCangNang = cangDepots.find(c => c.label.toLowerCase() === cangNangTrimmed.toLowerCase());
        if (matchedCangNang) {
          payload.cangNangId = matchedCangNang.value;
          payload.cangNangText = null;
        } else {
          payload.cangNangId = null;
          payload.cangNangText = cangNangTrimmed;
        }
      }

      const cangHaTrimmed = (payload.cangHaInput || "").trim();
      if (!cangHaTrimmed) {
        payload.cangHaId = null;
        payload.cangHaText = null;
      } else {
        const matchedCangHa = cangDepots.find(c => c.label.toLowerCase() === cangHaTrimmed.toLowerCase());
        if (matchedCangHa) {
          payload.cangHaId = matchedCangHa.value;
          payload.cangHaText = null;
        } else {
          payload.cangHaId = null;
          payload.cangHaText = cangHaTrimmed;
        }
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
        {requireDateChange && (
          <div
            className={clsx(
              "mb-3 px-3 py-2 rounded-lg border flex items-center gap-2 text-xs font-medium",
              isDateUnchanged
                ? "bg-amber-50 border-amber-300 text-amber-800"
                : "bg-emerald-50 border-emerald-300 text-emerald-800"
            )}
          >
            {isDateUnchanged ? (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>
                  Đã sao chép lô hàng thành công! Vui lòng chỉnh sửa <strong>Ngày kế hoạch</strong> sang một ngày khác để bật nút Lưu.
                </span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Đã thay đổi Ngày kế hoạch — bạn có thể nhấn Lưu lại.</span>
              </>
            )}
          </div>
        )}

        <form id="lohang-form" onSubmit={handleSubmit(onSubmit, onInvalid)}>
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

            <div>
              <label className={clsx("block text-xs font-medium mb-0.5", isDateUnchanged ? "text-amber-700 font-semibold" : "text-gray-700")}>
                Ngày kế hoạch {requireDateChange ? "(*)" : ""}
              </label>
              <input
                type="date"
                {...register("ngayKeoVe")}
                className={clsx(
                  "w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1",
                  isDateUnchanged
                    ? "border-amber-500 bg-amber-50/50 ring-1 ring-amber-400 focus:ring-amber-500"
                    : "focus:ring-blue-500"
                )}
              />
              {errors.ngayKeoVe && <p className="text-red-500 text-[11px] mt-0.5">{(errors.ngayKeoVe as any)?.message}</p>}
            </div>

            {/* Hồ sơ vận tải */}
            {renderInput("soToKhai", "Số Tờ khai")}
            {renderInput("soBookBill", "Booking / Bill")}
            {renderInput("soChi", "Chi tiết hàng")}
            {renderInput("daiLy", "Đại lý")}

            {/* Chuyển Loại xe, Hãng tàu, Cảng nâng, Cảng hạ lên Thông tin Lô hàng */}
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

            <div className="col-span-full">
              {renderInput("diemDongTraHang", "Tuyến đường vận chuyển")}
            </div>

            <div className="col-span-full">
              {renderInput("ghiChu", "Ghi chú")}
            </div>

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

            {/* NHÓM 2: THÔNG TIN VẬN TẢI (BẢNG 2 CỘT) */}
            <div className="col-span-full border-b pb-1 mt-1 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-green-700">Thông tin Vận tải</h3>
              {!initialData && (
                <span className="text-xs font-medium text-slate-600">
                  Tổng số lô hàng sẽ tạo:{" "}
                  <strong className={clsx(totalOrdersToCreate > 0 ? "text-blue-600" : "text-red-500")}>
                    {totalOrdersToCreate}
                  </strong>
                </span>
              )}
            </div>

            <div className="col-span-full">
              {!initialData ? (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-sm border-collapse">
                    <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
                      <tr>
                        <th className="px-3 py-1.5 text-left border-b border-r border-slate-200 w-3/5">
                          Loại xe / Cont
                        </th>
                        <th className="px-3 py-1.5 text-center border-b border-slate-200 w-2/5">
                          Số lượng
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {PRESET_LOAI_XE_CONT.map((type) => (
                        <tr key={type} className="hover:bg-slate-50">
                          <td className="px-3 py-1 border-r border-slate-200 font-medium text-slate-800">
                            {type}
                          </td>
                          <td className="px-2 py-1 text-center">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={presetQuantities[type] || ""}
                              onChange={(e) => handlePresetQtyChange(type, e.target.value)}
                              placeholder="0"
                              className="w-full h-7 px-2 text-center border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm"
                            />
                          </td>
                        </tr>
                      ))}
                      {customRows.map((row, idx) => {
                        const isLastBlank = idx === customRows.length - 1 && !row.loaiCont.trim() && !row.soLuong;
                        return (
                          <tr key={row.id} className="bg-amber-50/30 hover:bg-amber-50/60">
                            <td className="px-2 py-1 border-r border-slate-200">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={row.loaiCont}
                                  onChange={(e) => handleCustomRowChange(row.id, "loaiCont", e.target.value)}
                                  placeholder="Nhập loại xe/cont tự do (VD: 15T, Xe lạnh)..."
                                  className="w-full h-7 px-2 border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm bg-white"
                                />
                                {!isLastBlank && customRows.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveCustomRow(row.id)}
                                    className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors"
                                    title="Xóa dòng này"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="px-2 py-1 text-center">
                              <input
                                type="text"
                                inputMode="numeric"
                                value={row.soLuong}
                                onChange={(e) => handleCustomRowChange(row.id, "soLuong", e.target.value)}
                                placeholder="0"
                                className="w-full h-7 px-2 text-center border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm bg-white"
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-sm border-collapse">
                    <thead className="bg-slate-100 text-slate-700 text-xs uppercase">
                      <tr>
                        <th className="px-3 py-1.5 text-left border-b border-r border-slate-200 w-3/5">
                          Loại xe / Cont
                        </th>
                        <th className="px-3 py-1.5 text-center border-b border-slate-200 w-2/5">
                          Số lượng
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="px-2 py-1.5 border-r border-slate-200">
                          <div className="flex flex-col sm:flex-row gap-2">
                            <select
                              value={editLoaiContSelect}
                              onChange={(e) => {
                                setTransportError("");
                                setEditLoaiContSelect(e.target.value);
                              }}
                              className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                            >
                              {PRESET_LOAI_XE_CONT.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                              <option value="__custom__">Nhập tự do...</option>
                            </select>
                            {editLoaiContSelect === "__custom__" && (
                              <input
                                type="text"
                                value={editCustomLoaiCont}
                                onChange={(e) => {
                                  setTransportError("");
                                  setEditCustomLoaiCont(e.target.value);
                                }}
                                placeholder="Nhập loại xe/cont tự do..."
                                className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                              />
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-1.5 text-center font-semibold text-slate-700 bg-slate-50">
                          1
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {transportError && (
                <p className="text-red-500 text-xs mt-1 font-medium">{transportError}</p>
              )}
            </div>
          </div>

          <datalist id="cang-depots-list">
            {cangDepots.map(c => <option key={c.value} value={c.label} />)}
          </datalist>
        </form>
      </div>

      {/* FOOTER ĐÍNH ĐÁY VỚI PADDING NHỎ GỌN */}
      <div className="px-5 py-2 border-t flex items-center justify-between gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
        <div className="flex-1 min-w-0">
          {formErrorSummary && (
            <p className="text-red-600 text-xs font-medium truncate" title={formErrorSummary}>
              {formErrorSummary}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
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
            disabled={isSubmitting || isDateUnchanged}
            title={isDateUnchanged ? "Vui lòng đổi Ngày kế hoạch sang ngày khác trước khi lưu" : undefined}
            className="px-6 py-1.5 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg flex items-center font-medium text-sm shadow-sm transition"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            {isSubmitting ? "Đang lưu..." : "Lưu lại"}
          </button>
        </div>
      </div>
    </FormModal>
  );
}
