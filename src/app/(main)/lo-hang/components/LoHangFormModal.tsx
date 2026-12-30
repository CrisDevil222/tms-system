"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Save,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Plus,
  ChevronRight,
  ChevronLeft,
} from "lucide-react";
import FormModal from "@/components/ui/FormModal";
import SearchableSelect from "@/components/ui/SearchableSelect";
import clsx from "clsx";

const schema = z.object({
  maLo: z.string().optional(),
  maKhachHang: z.string().min(1, "Khách hàng không được để trống"),
  tenKhachHang: z.string().optional(),
  tenHangHoa: z.string().optional(),
  loaiCont: z.string().optional(),
  gioHenLay: z.string().optional(),
  ngayKeoVe: z.string().nullable().optional(),
  soToKhai: z.string().optional(),
  soBookBill: z.string().optional(),
  soChi: z.string().optional(),
  soSeal: z.string().optional(),
  hangTauId: z.any().optional(),
  hangTauInput: z.string().optional(),
  cangNangInput: z.string().optional(),
  cangHaInput: z.string().optional(),
  daiLy: z.string().optional(),
  diemDongTraHang: z.string().optional(),
  loaiHang: z.string().min(1, "Loại hàng không được để trống"),
  ghiChu: z.string().optional(),
  isHangChiDinh: z.boolean().optional(),
  sdtLaiXeNhanh: z.string().optional(),
  giaCuocVanChuyen: z.any().optional(),
});

type FormData = z.infer<typeof schema>;

const PRESET_LOAI_XE_CONT = [
  "20DC",
  "40DC",
  "40HC",
  "40SOC",
  "45HC",
  "40OT",
  "20OT",
  "40FR",
  "20FR",
  "40RF",
  "20RF",
  "40Tank",
  "20Tank",
  "1.25T",
  "2.5T",
  "3.5T",
  "5T",
  "7T",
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

interface TransportRow {
  id: number;
  selectedType: string;
  soLuong: string;
}

interface TransportGroup {
  key: string;
  loaiCont: string;
  qty: number;
}

interface DetailCellValues {
  soChi: string;
  soSeal: string;
}

export default function LoHangFormModal({
  isOpen,
  onClose,
  initialData,
  onSuccess,
  requireDateChange = false,
  originalNgayKeoVe = "",
  minCreateDate,
  maxCreateDate,
}: {
  isOpen: boolean;
  onClose: () => void;
  initialData: any;
  onSuccess: () => void;
  requireDateChange?: boolean;
  originalNgayKeoVe?: string;
  minCreateDate?: string;
  maxCreateDate?: string;
}) {
  const isEditMode = Boolean(initialData);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [khachHangs, setKhachHangs] = useState<any[]>([]);
  const [hangTaus, setHangTaus] = useState<any[]>([]);
  const [daiLys, setDaiLys] = useState<any[]>([]);
  const [cangDepots, setCangDepots] = useState<any[]>([]);

  const { sharedCangOptions, cangNangPreferred, cangHaPreferred } = useMemo(() => {
    const nangTypes = new Set(["cảng nâng", "bãi nâng"]);
    const haTypes = new Set(["cảng hạ", "bãi hạ", "cfs"]);
    const dedupByName = (items: any[]) => {
      const seen = new Set<string>();
      const out: any[] = [];
      for (const item of items) {
        const key = (item.label || "").trim().toLocaleLowerCase("vi");
        if (!key || seen.has(key)) continue;
        seen.add(key);
        out.push({ ...item, label: (item.label || "").trim() });
      }
      return out.sort((a, b) => {
        if (a.label === "-") return -1;
        if (b.label === "-") return 1;
        return a.label.localeCompare(b.label, "vi", { sensitivity: "base" });
      });
    };
    return {
      sharedCangOptions: dedupByName(cangDepots),
      cangNangPreferred: cangDepots.filter((c) =>
        nangTypes.has((c.loai || "").trim().toLocaleLowerCase("vi"))
      ),
      cangHaPreferred: cangDepots.filter((c) =>
        haTypes.has((c.loai || "").trim().toLocaleLowerCase("vi"))
      ),
    };
  }, [cangDepots]);

  // Màn 2: 2-column transport table states (Create mode)
  const nextRowIdRef = useRef(2);
  const [transportRows, setTransportRows] = useState<TransportRow[]>([
    { id: 1, selectedType: "", soLuong: "" },
  ]);
  const [transportError, setTransportError] = useState<string>("");

  // Màn 3: detail rows keyed by `${group.key}::${index}`
  const [detailValues, setDetailValues] = useState<Record<string, DetailCellValues>>({});

  // Validation error summary
  const [formErrorSummary, setFormErrorSummary] = useState<string>("");

  // Edit mode transport state
  const [editLoaiContSelect, setEditLoaiContSelect] = useState<string>("20DC");
  const [editCustomLoaiCont, setEditCustomLoaiCont] = useState<string>("");

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    control,
    watch,
    setValue,
    trigger,
    getValues,
    setError,
    clearErrors,
  } = useForm<any>({
    resolver: zodResolver(schema),
    defaultValues: {
      maLo: "",
      maKhachHang: "",
      tenKhachHang: "",
      tenHangHoa: "",
      loaiCont: "20DC",
      loaiHang: "NhapFCL",
      diemDongTraHang: "",
      ghiChu: "",
      isHangChiDinh: false,
      hangTauInput: "",
      cangNangInput: "",
      cangHaInput: "",
      sdtLaiXeNhanh: "",
      soBookBill: "",
      soChi: "",
      soSeal: "",
    },
  });

  const watchedNgayKeoVe = watch("ngayKeoVe") || "";
  const isDateUnchanged = Boolean(
    requireDateChange && (!watchedNgayKeoVe || watchedNgayKeoVe === (originalNgayKeoVe || ""))
  );

  useEffect(() => {
    if (isOpen) {
      const sortDashFirst = (items: { value: any; label: string }[]) =>
        [...items].sort((a, b) => (a.label === "-" ? -1 : b.label === "-" ? 1 : 0));

      fetch("/api/khach-hang").then(res => res.json()).then(res => {
        if (res.data) setKhachHangs(res.data.map((k: any) => ({
          value: k.maKhachHang,
          label: (k.tenKhachHang || "").toUpperCase(),
          diaChi: k.diaChi || "",
          diaChiGiaoHangChinh: k.diaChiGiaoHangChinh || "",
          defaultTuyenDuong: k.defaultTuyenDuong || k.diaChiGiaoHangChinh || k.diaChi || "",
        })));
      }).catch(() => {});

      fetch("/api/hang-tau").then(res => res.json()).then(res => {
        if (res.data) setHangTaus(sortDashFirst(res.data.map((k: any) => ({ value: k.id, label: k.tenHangTau }))));
      }).catch(() => {});

      fetch("/api/dai-ly").then(res => res.json()).then(res => {
        if (res.data) setDaiLys(sortDashFirst(res.data.map((k: any) => ({ value: k.tenDaiLy, label: k.tenDaiLy }))));
      }).catch(() => {});

      fetch("/api/cang-depot").then(res => res.json()).then(res => {
        if (res.data) setCangDepots(sortDashFirst(res.data.map((k: any) => ({ value: k.id, label: k.tenCang, loai: k.loai || "" }))));
      }).catch(() => {});
    }
  }, [isOpen]);

  useEffect(() => {
    setStep(1);
    setTransportError("");
    setFormErrorSummary("");
    if (initialData) {
      const rawGhiChu = (initialData.ghiChu || "").trim();
      const sanitizedGhiChu = /^Đã (cập nhật )?(gán|ghép) xe qua Điều xe$/i.test(rawGhiChu) ? "" : rawGhiChu;
      const existingLoaiCont = (initialData.loaiCont || "").trim();

      if (existingLoaiCont && existingLoaiCont !== "-" && !PRESET_LOAI_XE_CONT.includes(existingLoaiCont)) {
        setEditLoaiContSelect("__custom__");
        setEditCustomLoaiCont(existingLoaiCont);
      } else {
        setEditLoaiContSelect(existingLoaiCont || "-");
        setEditCustomLoaiCont("");
      }

      reset({
        maLo: initialData.maLo || "",
        maKhachHang: initialData.maKhachHang || "",
        tenKhachHang: initialData.tenKhachHang || "",
        tenHangHoa: initialData.tenHangHoa || "",
        loaiCont: existingLoaiCont || "-",
        loaiHang: initialData.loaiHang || "NhapFCL",
        gioHenLay: initialData.gioHenLay || "",
        ngayKeoVe: initialData.ngayKeoVe ? new Date(initialData.ngayKeoVe).toISOString().split('T')[0] : "",
        soToKhai: initialData.soToKhai || "",
        soBookBill: initialData.soBookBill || "",
        soChi: initialData.soChi || "",
        soSeal: initialData.soSeal || "",
        hangTauId: initialData.hangTauId || null,
        hangTauInput: initialData.hangTau?.tenHangTau || "",
        cangNangInput: initialData.cangNangText || initialData.cangNang?.tenCang || "",
        cangHaInput: initialData.cangHaText || initialData.cangHa?.tenCang || "",
        daiLy: initialData.daiLy || "",
        diemDongTraHang: initialData.diemDongTraHang || "",
        ghiChu: sanitizedGhiChu,
        isHangChiDinh: initialData.isHangChiDinh || false,
        sdtLaiXeNhanh: initialData.sdtLaiXeNhanh || "",
      });
    } else {
      nextRowIdRef.current = 2;
      setTransportRows([{ id: 1, selectedType: "", soLuong: "" }]);
      setDetailValues({});
      setEditLoaiContSelect("20DC");
      setEditCustomLoaiCont("");

      reset({
        maLo: "",
        maKhachHang: "",
        tenKhachHang: "",
        tenHangHoa: "",
        loaiCont: "",
        loaiHang: "NhapFCL",
        gioHenLay: "",
        ngayKeoVe: getTodayLocalYMD(),
        soToKhai: "",
        soBookBill: "",
        soChi: "",
        soSeal: "",
        hangTauId: null,
        hangTauInput: "",
        cangNangInput: "",
        cangHaInput: "",
        daiLy: "",
        diemDongTraHang: "",
        ghiChu: "",
        isHangChiDinh: false,
        sdtLaiXeNhanh: "",
      });
    }
  }, [initialData, reset, isOpen]);

  const transportGroups = useMemo<TransportGroup[]>(() => {
    const groups: TransportGroup[] = [];
    for (const row of transportRows) {
      const name = row.selectedType.trim();
      const qty = parseInt(row.soLuong || "", 10);
      if (name && !Number.isNaN(qty) && qty > 0) {
        groups.push({ key: `row:${row.id}`, loaiCont: name, qty });
      }
    }
    return groups;
  }, [transportRows]);

  const totalOrdersToCreate = useMemo(() => {
    return transportGroups.reduce((sum, g) => sum + g.qty, 0);
  }, [transportGroups]);

  if (!isOpen) return null;

  const sanitizeNaturalNumber = (val: string) => val.replace(/[^0-9]/g, "");

  const handleTransportRowChange = (
    id: number,
    field: "selectedType" | "soLuong",
    rawVal: string
  ) => {
    setTransportError("");
    setFormErrorSummary("");
    const val = field === "soLuong" ? sanitizeNaturalNumber(rawVal) : rawVal;
    setTransportRows(prev =>
      prev.map(r => (r.id === id ? { ...r, [field]: val } : r))
    );
  };

  const handleAddTransportRow = () => {
    setTransportError("");
    setTransportRows(prev => [
      ...prev,
      { id: nextRowIdRef.current++, selectedType: "", soLuong: "" },
    ]);
  };

  const handleRemoveTransportRow = (id: number) => {
    setTransportRows(prev => {
      if (prev.length <= 1) {
        return [{ id: nextRowIdRef.current++, selectedType: "", soLuong: "" }];
      }
      return prev.filter(r => r.id !== id);
    });
  };

  const handleDetailChange = (rowKey: string, field: "soChi" | "soSeal", value: string) => {
    setDetailValues(prev => ({
      ...prev,
      [rowKey]: {
        soChi: field === "soChi" ? value : (prev[rowKey]?.soChi || ""),
        soSeal: field === "soSeal" ? value : (prev[rowKey]?.soSeal || ""),
      },
    }));
  };

  const validateStep1 = async (): Promise<boolean> => {
    setFormErrorSummary("");
    const baseValid = await trigger(["maKhachHang", "loaiHang", "ngayKeoVe"]);
    const bookVal = (getValues("soBookBill") || "").trim();
    if (!bookVal) {
      setError("soBookBill", { type: "manual", message: "Booking / Bill không được để trống" });
    } else {
      clearErrors("soBookBill");
    }

    if (!isEditMode) {
      const ngayVal = (getValues("ngayKeoVe") || "").trim();
      const formatDmy = (ymd: string) => {
        const parts = ymd.split("-");
        return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : ymd;
      };
      if (ngayVal && minCreateDate && maxCreateDate && (ngayVal < minCreateDate || ngayVal > maxCreateDate)) {
        const msg = `Chỉ được thêm lô hàng trong phạm vi ±1 tháng (từ ${formatDmy(minCreateDate)} đến ${formatDmy(maxCreateDate)})`;
        setError("ngayKeoVe", { type: "manual", message: msg });
        setFormErrorSummary(msg);
        return false;
      } else {
        clearErrors("ngayKeoVe");
      }
    }

    if (!baseValid || !bookVal) {
      const msgs: string[] = [];
      if (!getValues("maKhachHang")) msgs.push("Khách hàng không được để trống");
      if (!bookVal) msgs.push("Booking / Bill không được để trống");
      if (errors.ngayKeoVe?.message) msgs.push(String(errors.ngayKeoVe.message));
      setFormErrorSummary(msgs.join(" • ") || "Vui lòng kiểm tra lại các trường thông tin bắt buộc.");
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    setTransportError("");
    setFormErrorSummary("");
    for (const row of transportRows) {
      const name = row.selectedType.trim();
      const qty = parseInt(row.soLuong || "", 10);
      if (!name && !Number.isNaN(qty) && qty > 0) {
        const msg = "Vui lòng chọn hoặc nhập loại xe/cont cho dòng đã điền số lượng.";
        setTransportError(msg);
        setFormErrorSummary(msg);
        return false;
      }
    }
    if (totalOrdersToCreate === 0) {
      const msg = "Vui lòng chọn loại xe/cont và nhập số lượng (>= 1) trong bảng Thông tin Vận tải.";
      setTransportError(msg);
      setFormErrorSummary(msg);
      return false;
    }
    if (totalOrdersToCreate > 100) {
      const msg = "Tổng số lượng lô hàng tạo mỗi lần tối đa 100.";
      setTransportError(msg);
      setFormErrorSummary(msg);
      return false;
    }
    return true;
  };

  const handleNextStep = async () => {
    if (step === 1) {
      if (await validateStep1()) setStep(2);
    } else if (step === 2) {
      if (validateStep2()) setStep(3);
    }
  };

  const handleStepTabClick = async (targetStep: 1 | 2 | 3) => {
    if (targetStep === step) return;
    if (targetStep < step) {
      setFormErrorSummary("");
      setTransportError("");
      setStep(targetStep);
      return;
    }
    if (step === 1) {
      if (!(await validateStep1())) return;
      if (targetStep === 2) {
        setStep(2);
        return;
      }
      if (!validateStep2()) {
        setStep(2);
        return;
      }
      setStep(3);
    } else if (step === 2 && targetStep === 3) {
      if (validateStep2()) setStep(3);
    }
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
    if (!isEditMode && step < 3) return;
    if (isDateUnchanged) return;

    const payload: any = { ...data };

    if (!isEditMode) {
      if (!(await validateStep1())) {
        setStep(1);
        return;
      }
      if (!validateStep2()) {
        setStep(2);
        return;
      }
    } else if (minCreateDate && maxCreateDate) {
      const ngayVal = (payload.ngayKeoVe || "").trim();
      if (ngayVal && (ngayVal < minCreateDate || ngayVal > maxCreateDate)) {
        const formatDmy = (ymd: string) => {
          const parts = ymd.split("-");
          return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : ymd;
        };
        const msg = `Chỉ được sửa lô hàng trong phạm vi ±1 tháng (từ ${formatDmy(minCreateDate)} đến ${formatDmy(maxCreateDate)})`;
        setError("ngayKeoVe", { type: "manual", message: msg });
        setFormErrorSummary(msg);
        return;
      }
    }
    if (!isEditMode) {

      const transportOrders: { loaiCont: string; soChi: string; soSeal: string }[] = [];
      for (const group of transportGroups) {
        for (let i = 0; i < group.qty; i++) {
          const cell = detailValues[`${group.key}::${i}`];
          transportOrders.push({
            loaiCont: group.loaiCont,
            soChi: cell?.soChi?.trim() || "",
            soSeal: cell?.soSeal?.trim() || "",
          });
        }
      }

      payload.transportOrders = transportOrders;
      payload.loaiCont = transportOrders[0].loaiCont;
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

      if (typeof payload.soToKhai === "string") {
        payload.soToKhai = payload.soToKhai.replace(/\s+/g, "");
      }

      const cangNangTrimmed = (payload.cangNangInput || "").trim();
      if (!cangNangTrimmed) {
        payload.cangNangId = null;
        payload.cangNangText = null;
      } else {
        const matchedCangNang =
          cangNangPreferred.find(c => c.label.toLowerCase() === cangNangTrimmed.toLowerCase()) ||
          cangDepots.find(c => c.label.toLowerCase() === cangNangTrimmed.toLowerCase());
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
        const matchedCangHa =
          cangHaPreferred.find(c => c.label.toLowerCase() === cangHaTrimmed.toLowerCase()) ||
          cangDepots.find(c => c.label.toLowerCase() === cangHaTrimmed.toLowerCase());
        if (matchedCangHa) {
          payload.cangHaId = matchedCangHa.value;
          payload.cangHaText = null;
        } else {
          payload.cangHaId = null;
          payload.cangHaText = cangHaTrimmed;
        }
      }

      const hangTauTrimmed = (payload.hangTauInput || "").replace(/\s+/g, "");
      if (!hangTauTrimmed) {
        payload.hangTauId = null;
        payload.hangTauText = null;
      } else {
        const matchedHangTau = hangTaus.find(h => h.label.toLowerCase() === hangTauTrimmed.toLowerCase());
        if (matchedHangTau) {
          payload.hangTauId = matchedHangTau.value;
          payload.hangTauText = null;
        } else {
          payload.hangTauId = null;
          payload.hangTauText = hangTauTrimmed;
        }
      }

      delete payload.hangTauInput;
      delete payload.cangNangInput;
      delete payload.cangHaInput;

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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

  // Tắt gợi ý lịch sử nhập liệu của trình duyệt nhưng vẫn cho phép sao chép/dán từ clipboard
  const noHistoryProps = {
    autoComplete: "off",
    "aria-autocomplete": "none" as const,
    "data-lpignore": "true",
    "data-form-type": "other",
  };

  const renderInput = (name: string, label: string, type = "text", placeholder = "") => (
    <div>
      <label className="block text-xs font-medium text-gray-700 mb-0.5">
        {label}
      </label>
      <input
        type={type}
        {...register(name)}
        {...noHistoryProps}
        className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
        placeholder={placeholder || `Nhập ${label.replace(" (*)", "").toLowerCase()}...`}
        step={type === 'number' ? 'any' : undefined}
      />
      {errors[name] && <p className="text-red-500 text-[11px] mt-0.5">{(errors[name] as any)?.message}</p>}
    </div>
  );

  // Reusable "Thông tin chung 1" block (Màn 1 & Edit mode)
  const renderThongTinChung = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3 gap-y-2">
      <div className="col-span-full border-b pb-1">
        <h3 className="text-sm font-semibold text-green-700">
          {isEditMode ? "Thông tin chung" : "Thông tin chung 1"}
        </h3>
      </div>

      {/* Hàng 1: Giữ nguyên (Mã lô | Khách hàng (*) | Loại hàng) */}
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
            <SearchableSelect
              options={khachHangs.map((k) => ({ value: k.value, label: k.label }))}
              value={field.value ?? ""}
              placeholder="Chọn khách hàng..."
              emptyOptionLabel="Chọn khách hàng..."
              searchPlaceholder="Gõ tên khách hàng bất kỳ để tìm..."
              onChange={(val) => {
                field.onChange(val);
                const kh = khachHangs.find(k => k.value === val);
                if (kh) {
                  setValue("tenKhachHang", kh.label);
                  setValue("diemDongTraHang", kh.defaultTuyenDuong || "", {
                    shouldDirty: true,
                    shouldTouch: true,
                  });
                } else {
                  setValue("tenKhachHang", "");
                  setValue("diemDongTraHang", "");
                }
              }}
            />
          )}
        />
        {errors.maKhachHang && <p className="text-red-500 text-[11px] mt-0.5">{errors.maKhachHang.message as string}</p>}
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-0.5">Loại hàng</label>
        <select {...register("loaiHang")} className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white">
          <option value="NhapFCL">Nhập FCL</option>
          <option value="NhapLCL">Nhập LCL</option>
          <option value="XuatFCL">Xuất FCL</option>
          <option value="XuatLCL">Xuất LCL</option>
          <option value="ChuyenKho">Chuyển kho</option>
          <option value="ChiDinh">Chỉ định</option>
          {initialData?.loaiHang &&
            !["NhapFCL", "NhapLCL", "XuatFCL", "XuatLCL", "ChuyenKho", "ChiDinh"].includes(initialData.loaiHang) && (
              <option value={initialData.loaiHang}>{initialData.loaiHang}</option>
            )}
        </select>
      </div>

      {/* Hàng 2: Số tờ khai | Booking / Bill (*) | Hãng tàu | GW */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-0.5">Số tờ khai</label>
        <input
          type="text"
          {...register("soToKhai", {
            onChange: (e) => {
              e.target.value = e.target.value.replace(/\s+/g, "");
            },
          })}
          {...noHistoryProps}
          onKeyDown={(e) => {
            if (e.key === " ") e.preventDefault();
          }}
          className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
          placeholder="Nhập số tờ khai (không dấu cách)..."
        />
        {errors.soToKhai && <p className="text-red-500 text-[11px] mt-0.5">{(errors.soToKhai as any)?.message}</p>}
      </div>
      {renderInput("soBookBill", isEditMode ? "Booking / Bill" : "Booking / Bill (*)", "text", "Nhập booking / bill...")}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-0.5">Hãng tàu</label>
        <Controller
          control={control}
          name="daiLy"
          render={({ field }) => {
            const val = field.value ?? "";
            const seen = new Set<string>();
            const options: { value: string; label: string }[] = [];
            for (const d of daiLys) {
              const label = (d.label || "").trim();
              if (!label || seen.has(label)) continue;
              seen.add(label);
              options.push({ value: label, label });
            }
            if (val && !options.some((opt) => opt.value === val)) {
              options.unshift({ value: val, label: val });
            }
            return (
              <SearchableSelect
                options={options}
                value={val}
                onChange={field.onChange}
                placeholder="Chọn hãng tàu..."
                searchPlaceholder="Nhập tên hãng tàu để tìm..."
                emptyOptionLabel="-- Không chọn --"
              />
            );
          }}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-0.5">GW</label>
        <input
          type="text"
          {...register("hangTauInput", {
            onChange: (e) => {
              e.target.value = e.target.value.replace(/\s+/g, "");
            },
          })}
          {...noHistoryProps}
          onKeyDown={(e) => {
            if (e.key === " ") e.preventDefault();
          }}
          className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
          placeholder="Nhập GW (không dấu cách)..."
        />
      </div>

      {/* Hàng 3: Cảng nâng | Cảng hạ / CFS | Ngày kế hoạch | Giờ giao */}
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-0.5">Cảng nâng</label>
        <Controller
          control={control}
          name="cangNangInput"
          render={({ field }) => {
            const val = field.value ?? "";
            const options = sharedCangOptions.map((c) => ({
              value: c.label,
              label: c.label,
            }));
            if (val && !options.some((opt) => opt.value === val)) {
              options.unshift({ value: val, label: val });
            }
            return (
              <SearchableSelect
                options={options}
                value={val}
                onChange={field.onChange}
                placeholder="Chọn cảng nâng..."
                searchPlaceholder="Nhập tên cảng / bãi / CFS..."
                emptyOptionLabel="-- Không chọn --"
              />
            );
          }}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-700 mb-0.5">Cảng hạ / CFS</label>
        <Controller
          control={control}
          name="cangHaInput"
          render={({ field }) => {
            const val = field.value ?? "";
            const options = sharedCangOptions.map((c) => ({
              value: c.label,
              label: c.label,
            }));
            if (val && !options.some((opt) => opt.value === val)) {
              options.unshift({ value: val, label: val });
            }
            return (
              <SearchableSelect
                options={options}
                value={val}
                onChange={field.onChange}
                placeholder="Chọn cảng hạ / CFS..."
                searchPlaceholder="Nhập tên cảng / bãi / CFS..."
                emptyOptionLabel="-- Không chọn --"
              />
            );
          }}
        />
      </div>

      <div>
        <label className={clsx("block text-xs font-medium mb-0.5", isDateUnchanged ? "text-amber-700 font-semibold" : "text-gray-700")}>
          Ngày kế hoạch {requireDateChange ? "(*)" : ""}
        </label>
        <input
          type="date"
          min={minCreateDate || undefined}
          max={maxCreateDate || undefined}
          {...register("ngayKeoVe")}
          className={clsx(
            "w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1",
            isDateUnchanged
              ? "border-amber-500 bg-amber-50/50 ring-1 ring-amber-400 focus:ring-amber-500"
              : "focus:ring-blue-500"
          )}
        />
        {minCreateDate && maxCreateDate && !errors.ngayKeoVe && (
          <p className="text-slate-500 text-[10px] mt-0.5">
            Phạm vi cho phép: {minCreateDate.split("-").reverse().join("/")} → {maxCreateDate.split("-").reverse().join("/")} (±1 tháng)
          </p>
        )}
        {errors.ngayKeoVe && <p className="text-red-500 text-[11px] mt-0.5">{(errors.ngayKeoVe as any)?.message}</p>}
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

      <div className="col-span-full">
        {renderInput("diemDongTraHang", "Tuyến đường vận chuyển")}
      </div>

      <div className="col-span-full">
        {renderInput("ghiChu", "Ghi chú")}
      </div>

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
    </div>
  );

  // Màn 2: Thông tin chung 2 (menu bảng chọn + nút Thêm mới bên dưới)
  const renderThongTinVanTaiStep2 = () => (
    <div className="space-y-2.5">
      <div className="border-b pb-1 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-green-700">Thông tin chung 2</h3>
        <span className="text-xs font-medium text-slate-600">
          Tổng số lô hàng sẽ tạo:{" "}
          <strong className={clsx(totalOrdersToCreate > 0 ? "text-blue-600" : "text-red-500")}>
            {totalOrdersToCreate}
          </strong>
        </span>
      </div>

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
            {transportRows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="px-2 py-1.5 border-r border-slate-200">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <select
                      value={row.selectedType}
                      onChange={(e) => handleTransportRowChange(row.id, "selectedType", e.target.value)}
                      className="w-full h-8 px-2.5 py-1 text-sm border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                    >
                      <option value="">-- Chọn loại xe / cont --</option>
                      {PRESET_LOAI_XE_CONT.map((type) => (
                        <option key={type} value={type}>
                          {type}
                        </option>
                      ))}
                      <option value="-">-</option>
                    </select>
                  </div>
                </td>
                <td className="px-2 py-1.5 text-center">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={row.soLuong}
                      onChange={(e) => handleTransportRowChange(row.id, "soLuong", e.target.value)}
                      {...noHistoryProps}
                      placeholder="0"
                      className="w-full h-8 px-2 text-center border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 text-sm bg-white"
                    />
                    {transportRows.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveTransportRow(row.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                        title="Xóa dòng này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <button
          type="button"
          onClick={handleAddTransportRow}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-md text-xs font-semibold transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Thêm mới
        </button>
      </div>

      {transportError && (
        <p className="text-red-500 text-xs font-medium">{transportError}</p>
      )}
    </div>
  );

  // Màn 3: Thông tin chung 3 (CON'T # & SEAL #, Optional)
  const renderChiTietHangStep3 = () => (
    <div className="space-y-2.5">
      <div className="border-b pb-1 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-green-700">
          Thông tin chung 3
        </h3>
        <span className="text-xs text-slate-500 italic">
          Tùy chọn — không có trường bắt buộc ({totalOrdersToCreate} lô hàng)
        </span>
      </div>

      <div className="border border-slate-300 rounded-lg overflow-hidden">
        <table className="w-full text-sm border-collapse">
          <thead className="bg-slate-100 text-slate-800 text-xs uppercase">
            <tr>
              <th className="px-3 py-2 text-center border-b border-r border-slate-300 w-1/5">
                Loại xe
              </th>
              <th className="px-3 py-2 text-left border-b border-r border-slate-300 w-2/5">
                Chi tiết hàng/CON&apos;T #
              </th>
              <th className="px-3 py-2 text-left border-b border-slate-300 w-2/5">
                SEAL #
              </th>
            </tr>
          </thead>
          <tbody>
            {transportGroups.map((group, groupIdx) =>
              Array.from({ length: group.qty }, (_, itemIdx) => {
                const rowKey = `${group.key}::${itemIdx}`;
                const cell = detailValues[rowKey] || { soChi: "", soSeal: "" };
                const isGroupTop = groupIdx > 0 && itemIdx === 0;
                return (
                  <tr
                    key={rowKey}
                    className={clsx(
                      "hover:bg-slate-50",
                      isGroupTop && "border-t-2 border-t-slate-400"
                    )}
                  >
                    {itemIdx === 0 && (
                      <td
                        rowSpan={group.qty}
                        className="px-3 py-2 text-center align-middle font-bold text-slate-800 bg-slate-50/70 border-r border-b border-slate-300"
                      >
                        {group.loaiCont}
                      </td>
                    )}
                    <td className="px-2 py-1 border-r border-b border-slate-300">
                      <input
                        type="text"
                        value={cell.soChi}
                        onChange={(e) => handleDetailChange(rowKey, "soChi", e.target.value)}
                        {...noHistoryProps}
                        placeholder={`Nhập chi tiết hàng / cont# (${group.loaiCont} #${itemIdx + 1})...`}
                        className="w-full h-7 px-2 text-sm border border-transparent hover:border-slate-200 focus:border-blue-500 rounded focus:outline-none bg-transparent focus:bg-white"
                      />
                    </td>
                    <td className="px-2 py-1 border-b border-slate-300">
                      <input
                        type="text"
                        value={cell.soSeal}
                        onChange={(e) => handleDetailChange(rowKey, "soSeal", e.target.value)}
                        {...noHistoryProps}
                        placeholder={`Nhập seal# (${group.loaiCont} #${itemIdx + 1})...`}
                        className="w-full h-7 px-2 text-sm border border-transparent hover:border-slate-200 focus:border-blue-500 rounded focus:outline-none bg-transparent focus:bg-white"
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  // Edit mode: single-row transport + detail editing
  const renderEditTransportAndDetail = () => (
    <div className="mt-3 space-y-2">
      <div className="border-b pb-1">
        <h3 className="text-sm font-semibold text-green-700">Thông tin vận tải &amp; Chi tiết hàng</h3>
      </div>

      <div className="border border-slate-300 rounded-lg overflow-hidden">
        <table className="w-full text-sm border-collapse">
          <thead className="bg-slate-100 text-slate-800 text-xs uppercase">
            <tr>
              <th className="px-3 py-1.5 text-left border-b border-r border-slate-300 w-1/3">
                Loại xe / Cont
              </th>
              <th className="px-3 py-1.5 text-left border-b border-r border-slate-300 w-1/3">
                Chi tiết hàng/CON&apos;T #
              </th>
              <th className="px-3 py-1.5 text-left border-b border-slate-300 w-1/3">
                SEAL #
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="px-2 py-1.5 border-r border-slate-300 align-top">
                <div className="flex flex-col gap-1.5">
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
                    <option value="-">-</option>
                    {editLoaiContSelect &&
                      editLoaiContSelect !== "-" &&
                      editLoaiContSelect !== "__custom__" &&
                      !PRESET_LOAI_XE_CONT.includes(editLoaiContSelect) && (
                        <option value={editLoaiContSelect}>{editLoaiContSelect}</option>
                      )}
                  </select>
                </div>
              </td>
              <td className="px-2 py-1.5 border-r border-slate-300 align-top">
                <input
                  type="text"
                  {...register("soChi")}
                  {...noHistoryProps}
                  placeholder="Nhập chi tiết hàng/CON'T #..."
                  className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                />
              </td>
              <td className="px-2 py-1.5 align-top">
                <input
                  type="text"
                  {...register("soSeal")}
                  {...noHistoryProps}
                  placeholder="Nhập SEAL #..."
                  className="w-full h-8 px-2.5 py-1 text-sm border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {transportError && (
        <p className="text-red-500 text-xs font-medium">{transportError}</p>
      )}
    </div>
  );

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title={initialData ? "Sửa lô hàng" : "Thêm lô hàng mới"} width="xl">
      <div className="px-5 py-2.5">
        {/* Stepper bar in Create mode */}
        {!isEditMode && (
          <div className="mb-3 flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg p-1.5">
            {[
              { num: 1 as const, label: "1. Thông tin chung 1" },
              { num: 2 as const, label: "2. Thông tin chung 2" },
              { num: 3 as const, label: "3. Thông tin chung 3" },
            ].map((item, idx) => {
              const isActive = step === item.num;
              const isCompleted = step > item.num;
              return (
                <div key={item.num} className="flex items-center flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleStepTabClick(item.num)}
                    className={clsx(
                      "w-full px-3 py-1.5 rounded-md text-xs font-semibold transition-colors text-center truncate cursor-pointer",
                      isActive
                        ? "bg-blue-600 text-white shadow-sm"
                        : isCompleted
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    )}
                  >
                    {item.label}
                  </button>
                  {idx < 2 && (
                    <ChevronRight className="w-4 h-4 text-slate-400 mx-1 flex-shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        )}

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

        <form
          id="lohang-form"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault();
            if (!isEditMode && step < 3) return;
            handleSubmit(onSubmit, onInvalid)(e);
          }}
          onKeyDown={(e) => {
            if (
              e.key === "Enter" &&
              !isEditMode &&
              step < 3 &&
              (e.target as HTMLElement)?.tagName === "INPUT"
            ) {
              e.preventDefault();
              handleNextStep();
            }
          }}
        >
          {isEditMode ? (
            <>
              {renderThongTinChung()}
              {renderEditTransportAndDetail()}
            </>
          ) : (
            <>
              <div className={step === 1 ? "block" : "hidden"}>{renderThongTinChung()}</div>
              <div className={step === 2 ? "block" : "hidden"}>{renderThongTinVanTaiStep2()}</div>
              <div className={step === 3 ? "block" : "hidden"}>{renderChiTietHangStep3()}</div>
            </>
          )}

        </form>
      </div>

      {/* FOOTER ĐÍNH ĐÁY */}
      <div className="px-5 py-2 border-t flex items-center justify-between gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
        <div className="flex-1 min-w-0">
          {formErrorSummary && (
            <p className="text-red-600 text-xs font-medium truncate" title={formErrorSummary}>
              {formErrorSummary}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2.5 flex-shrink-0">
          {!isEditMode && step > 1 && (
            <button
              type="button"
              onClick={() => {
                setFormErrorSummary("");
                setTransportError("");
                setStep((step - 1) as 1 | 2);
              }}
              className="px-4 py-1.5 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition bg-white inline-flex items-center"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Quay lại
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium text-sm transition bg-white"
          >
            Hủy
          </button>

          {!isEditMode && step < 3 ? (
            <button
              key="btn-next-step"
              type="button"
              onClick={handleNextStep}
              className="px-5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg inline-flex items-center font-medium text-sm shadow-sm transition cursor-pointer"
            >
              Tiếp theo
              <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          ) : (
            <button
              key="btn-save-order"
              type="button"
              onClick={() => handleSubmit(onSubmit, onInvalid)()}
              disabled={isSubmitting || isDateUnchanged}
              title={isDateUnchanged ? "Vui lòng đổi Ngày kế hoạch sang ngày khác trước khi lưu" : undefined}
              className="px-6 py-1.5 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg flex items-center font-medium text-sm shadow-sm transition cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              {isSubmitting ? "Đang lưu..." : "Lưu lại"}
            </button>
          )}
        </div>
      </div>
    </FormModal>
  );
}
