"use client";

import { useEffect, useState } from "react";
import { Save, Loader2, Info } from "lucide-react";
import FormModal from "@/components/ui/FormModal";
import Combobox from "@/components/ui/Combobox";
import SearchableSelect from "@/components/ui/SearchableSelect";

function formatBienSoXe(raw: string | null | undefined): string {
  if (!raw) return "";
  const trimmed = raw.trim().toUpperCase();
  const cleaned = trimmed.replace(/[\s.\-]+/g, "");
  const match5 = cleaned.match(/^(\d{2}[A-Z]{1,2})(\d{3})(\d{2})$/);
  if (match5) return `${match5[1]}-${match5[2]}.${match5[3]}`;
  const match4 = cleaned.match(/^(\d{2}[A-Z]{1,2})(\d{4})$/);
  if (match4) return `${match4[1]}-${match4[2]}`;
  return trimmed;
}

function formatPhoneDashed(phone: string | null | undefined): string {
  const raw = (phone || "").trim();
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
  }
  return raw;
}

function parsePlateParts(plate: string | null | undefined): [string, string, string] {
  const raw = (plate || "").trim().toUpperCase();
  if (!raw) return ["", "", ""];
  const m = raw.match(/^([0-9A-Z]+)-(\d+)\.(\d+)$/);
  if (m) return [m[1], m[2], m[3]];
  const dashIdx = raw.indexOf("-");
  if (dashIdx > -1) {
    const left = raw.slice(0, dashIdx);
    const right = raw.slice(dashIdx + 1);
    const dotIdx = right.indexOf(".");
    if (dotIdx > -1) {
      return [left, right.slice(0, dotIdx), right.slice(dotIdx + 1)];
    }
    return [left, right.slice(0, 3), right.slice(3, 5)];
  }
  return [raw, "", ""];
}

export default function DieuXeFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [loaiNhaXeChuyen, setLoaiNhaXeChuyen] = useState<"noi_bo" | "thue_ngoai">("noi_bo");
  const [xeId, setXeId] = useState<number | null>(null);
  const [xeLabel, setXeLabel] = useState<string>("");
  const [laiXeId, setLaiXeId] = useState<number | null>(null);
  const [laiXeLabel, setLaiXeLabel] = useState<string>("");
  const [laiXeName, setLaiXeName] = useState<string>("");
  const [sdtLaiXeNhanh, setSdtLaiXeNhanh] = useState<string>("");
  const [romoocId, setRomoocId] = useState<number | null>(null);
  const [romoocLabel, setRomoocLabel] = useState<string>("");
  
  const [nhaThaus, setNhaThaus] = useState<any[]>([]);
  const [tenNhaXeNgoai, setTenNhaXeNgoai] = useState<string>("");
  const [platePart1, setPlatePart1] = useState<string>("");
  const [platePart2, setPlatePart2] = useState<string>("");
  const [platePart3, setPlatePart3] = useState<string>("");
  const [laiXeNameNgoai, setLaiXeNameNgoai] = useState<string>("");

  const [autoFilled, setAutoFilled] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetch("/api/nha-thau")
        .then((res) => res.json())
        .then((res) => {
          if (res.data) {
            const sorted = [...res.data].sort((a: any, b: any) =>
              a.tenNhaThau === "SUB" ? -1 : b.tenNhaThau === "SUB" ? 1 : 0
            );
            setNhaThaus(sorted);
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      const isThueNgoai = initialData.loaiNhaXeChuyen === "thue_ngoai";
      setLoaiNhaXeChuyen(isThueNgoai ? "thue_ngoai" : "noi_bo");
      setXeId(initialData.xeId || null);
      setXeLabel(initialData.xe?.bienSoXe ? formatBienSoXe(initialData.xe.bienSoXe) : "");
      setLaiXeId(initialData.laiXeId || null);
      setLaiXeName(isThueNgoai ? "" : (initialData.laiXeName || ""));
      setSdtLaiXeNhanh(initialData.sdtLaiXeNhanh ? formatPhoneDashed(initialData.sdtLaiXeNhanh) : "");
      setLaiXeLabel(
        !isThueNgoai && initialData.laiXeName
          ? initialData.sdtLaiXeNhanh
            ? `${initialData.laiXeName} - ${formatPhoneDashed(initialData.sdtLaiXeNhanh)}`
            : initialData.laiXeName
          : ""
      );
      setRomoocId(initialData.romoocId || null);
      setRomoocLabel(initialData.romooc?.bienSoRoMooc || "");

      if (isOpen && initialData.xeId && !initialData.xe?.bienSoXe) {
        fetch(`/api/xe?search=`)
          .then((res) => res.json())
          .then((json) => {
            const found = json.data?.find((x: any) => x.id === initialData.xeId);
            if (found) setXeLabel(`${formatBienSoXe(found.bienSoXe)} (${found.loaiXe || "Chưa rõ"})`);
          })
          .catch(() => {});
      }
      if (isOpen && initialData.romoocId && !initialData.romooc?.bienSoRoMooc) {
        fetch(`/api/ro-mooc?search=`)
          .then((res) => res.json())
          .then((json) => {
            const found = json.data?.find((r: any) => r.id === initialData.romoocId);
            if (found) setRomoocLabel(`${found.bienSoRoMooc} (${found.loaiRoMooc || "Chưa rõ"})`);
          })
          .catch(() => {});
      }
      
      setTenNhaXeNgoai(initialData.tenNhaXeNgoai || "");
      const [p1, p2, p3] = parsePlateParts(initialData.bienSoXeNgoai);
      setPlatePart1(p1);
      setPlatePart2(p2);
      setPlatePart3(p3);
      setLaiXeNameNgoai(isThueNgoai ? (initialData.laiXeName || "") : "");
      
      setAutoFilled(false);
    }
  }, [initialData, isOpen]);

  // Handler khi chọn xe -> Tự động điền Tài xế & Rơ moóc
  const handleSelectXe = async (val: string | null, item: any) => {
    setXeId(val ? parseInt(val) : null);
    setXeLabel(item ? `${formatBienSoXe(item.bienSoXe)} (${item.loaiXe || "Chưa rõ"})` : "");
    if (!val) return;
    
    try {
      const res = await fetch(`/api/ghep-xe-tai-xe`);
      const json = await res.json();
      if (json.data) {
        const match = json.data.find((g: any) => g.xeId === parseInt(val));
        if (match) {
           let filled = false;
           if (!laiXeId && match.taiXeId) {
             setLaiXeId(match.taiXeId);
             setLaiXeName(match.taiXe?.hoTen || "");
             setLaiXeLabel(
               match.taiXe?.hoTen
                 ? `${match.taiXe.hoTen}${match.taiXe.soDienThoai ? ` - ${match.taiXe.soDienThoai}` : ""}`
                 : ""
             );
             if (match.taiXe?.soDienThoai) {
               setSdtLaiXeNhanh(formatPhoneDashed(match.taiXe.soDienThoai));
             }
             filled = true;
           }
           if (!romoocId && match.romoocId) {
             setRomoocId(match.romoocId);
             setRomoocLabel(match.romooc ? `${match.romooc.bienSoRoMooc} (${match.romooc.loaiRoMooc || "Chưa rõ"})` : "");
             filled = true;
           }
           if (filled) setAutoFilled(true);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Handler khi chọn tài xế -> Tự động điền Xe & Rơ moóc
  const handleSelectTaiXe = async (val: string | null, item: any) => {
    setLaiXeId(val ? parseInt(val) : null);
    setLaiXeName(item ? item.hoTen : "");
    setLaiXeLabel(item ? `${item.hoTen} - ${item.soDienThoai}` : "");
    setSdtLaiXeNhanh(item?.soDienThoai ? formatPhoneDashed(item.soDienThoai) : "");
    if (!val) return;
    
    try {
      const res = await fetch(`/api/ghep-xe-tai-xe`);
      const json = await res.json();
      if (json.data) {
        const match = json.data.find((g: any) => g.taiXeId === parseInt(val));
        if (match) {
           let filled = false;
           if (!xeId && match.xeId) {
             setXeId(match.xeId);
             setXeLabel(match.xe ? `${formatBienSoXe(match.xe.bienSoXe)} (${match.xe.loaiXe || "Chưa rõ"})` : "");
             filled = true;
           }
           if (!romoocId && match.romoocId) {
             setRomoocId(match.romoocId);
             setRomoocLabel(match.romooc ? `${match.romooc.bienSoRoMooc} (${match.romooc.loaiRoMooc || "Chưa rõ"})` : "");
             filled = true;
           }
           if (filled) setAutoFilled(true);
        }
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (!isOpen || !initialData) return null;

  const combineOutsidePlate = () => {
    const p1 = platePart1.trim().toUpperCase();
    const p2 = platePart2.trim();
    const p3 = platePart3.trim();
    if (!p1 && !p2 && !p3) return "";
    if (p1 && p2 && p3) return `${p1}-${p2}.${p3}`;
    if (p1 && p2) return `${p1}-${p2}`;
    return `${p1}${p2}${p3}`;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    setIsSubmitting(true);
    try {
      const combinedPlate = combineOutsidePlate();
      const isGaned = (loaiNhaXeChuyen === "noi_bo" && (xeId || laiXeId || romoocId)) || 
                      (loaiNhaXeChuyen === "thue_ngoai" && (tenNhaXeNgoai.trim() || combinedPlate || laiXeNameNgoai.trim()));
                      
      const res = await fetch(`/api/lo-hang/${initialData.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          loaiNhaXeChuyen,
          xeId: loaiNhaXeChuyen === "noi_bo" ? xeId : null,
          laiXeId: loaiNhaXeChuyen === "noi_bo" ? laiXeId : null,
          laiXeName: loaiNhaXeChuyen === "noi_bo" ? (laiXeName || null) : (laiXeNameNgoai.trim() || null),
          sdtLaiXeNhanh: loaiNhaXeChuyen === "noi_bo" ? (sdtLaiXeNhanh ? formatPhoneDashed(sdtLaiXeNhanh) : null) : (initialData.sdtLaiXeNhanh || null),
          romoocId: loaiNhaXeChuyen === "noi_bo" ? romoocId : null,
          tenNhaXeNgoai: loaiNhaXeChuyen === "thue_ngoai" ? (tenNhaXeNgoai.trim() || null) : null,
          bienSoXeNgoai: loaiNhaXeChuyen === "thue_ngoai" ? (combinedPlate || null) : null,
          trangThai: isGaned ? "da_gan_xe" : "chua_gan_xe",
        })
      });
      
      if (res.ok) {
        onSuccess();
        onClose();
      } else {
        const err = await res.json();
        alert(err.error || "Có lỗi xảy ra");
      }
    } catch (e) {
      alert("Lỗi kết nối");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormModal 
      isOpen={isOpen} 
      onClose={onClose} 
      title={initialData.trangThai !== "chua_gan_xe" ? `Sửa gán xe cho Lô hàng: ${initialData.maLo}` : `Gán xe cho Lô hàng: ${initialData.maLo}`}
    >
        <div className="p-6">
          <form id="dieu-xe-form" onSubmit={onSubmit} className="space-y-4 relative z-[60]">
            
            <div className="flex gap-4 mb-4">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  checked={loaiNhaXeChuyen === "noi_bo"}
                  onChange={() => setLoaiNhaXeChuyen("noi_bo")}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium">Nhà xe nội bộ (VTHL)</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  checked={loaiNhaXeChuyen === "thue_ngoai"}
                  onChange={() => setLoaiNhaXeChuyen("thue_ngoai")}
                  className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium">Thuê ngoài</span>
              </label>
            </div>

            {loaiNhaXeChuyen === "noi_bo" ? (
              <>
                {autoFilled && (
                  <div className="flex items-center gap-2 p-3 bg-blue-50 text-blue-700 rounded-lg text-sm mb-2">
                    <Info className="w-4 h-4" />
                    Đã tự động điền theo ghép mặc định - có thể đổi lại nếu cần
                  </div>
                )}

                <div className="relative z-[65]">
                  <label className="block text-sm font-medium mb-1">Xe</label>
                  <Combobox 
                    value={xeId?.toString() || ""}
                    displayValue={xeLabel}
                    onChange={handleSelectXe}
                    onSearch={async (term) => {
                      const res = await fetch(`/api/xe?search=${term}`);
                      const json = await res.json();
                      return json.data || [];
                    }}
                    renderItem={(item) => `${formatBienSoXe(item.bienSoXe)} (${item.loaiXe || 'Chưa rõ'})`}
                    keyExtractor={(item) => item.id.toString()}
                    placeholder="Tìm biển số xe..."
                  />
                </div>
                
                <div className="relative z-[64]">
                  <label className="block text-sm font-medium mb-1">Tài xế</label>
                  <Combobox 
                    value={laiXeId?.toString() || ""}
                    displayValue={laiXeLabel}
                    onChange={handleSelectTaiXe}
                    onSearch={async (term) => {
                      const res = await fetch(`/api/tai-xe?search=${term}`);
                      const json = await res.json();
                      return json.data || [];
                    }}
                    renderItem={(item) => `${item.hoTen} - ${item.soDienThoai}`}
                    keyExtractor={(item) => item.id.toString()}
                    placeholder="Tìm tài xế..."
                  />
                </div>

                <div className="relative z-[63]">
                  <label className="block text-sm font-medium mb-1">Rơ-mooc</label>
                  <Combobox 
                    value={romoocId?.toString() || ""}
                    displayValue={romoocLabel}
                    onChange={(val, item) => {
                      setRomoocId(val ? parseInt(val) : null);
                      setRomoocLabel(item ? `${item.bienSoRoMooc} (${item.loaiRoMooc || "Chưa rõ"})` : "");
                    }}
                    onSearch={async (term) => {
                      const res = await fetch(`/api/ro-mooc?search=${term}`);
                      const json = await res.json();
                      return json.data || [];
                    }}
                    renderItem={(item) => `${item.bienSoRoMooc} (${item.loaiRoMooc || 'Chưa rõ'})`}
                    keyExtractor={(item) => item.id.toString()}
                    placeholder="Tìm biển số Rơ-mooc..."
                  />
                </div>
              </>
            ) : (
              <>
                <div className="relative z-[65]">
                  <label className="block text-sm font-medium mb-1">Tên nhà xe ngoài</label>
                  <SearchableSelect
                    options={[
                      ...nhaThaus.map((nt) => ({
                        value: nt.tenNhaThau,
                        label:
                          nt.maNhaThau && nt.maNhaThau !== nt.tenNhaThau
                            ? `${nt.tenNhaThau} (${nt.maNhaThau})`
                            : nt.tenNhaThau,
                      })),
                      ...(tenNhaXeNgoai && !nhaThaus.some((nt) => nt.tenNhaThau === tenNhaXeNgoai)
                        ? [{ value: tenNhaXeNgoai, label: tenNhaXeNgoai }]
                        : []),
                    ]}
                    value={tenNhaXeNgoai}
                    onChange={(val) => setTenNhaXeNgoai(val)}
                    placeholder="-- Chọn nhà xe ngoài --"
                    emptyOptionLabel="-- Chọn nhà xe ngoài --"
                    searchPlaceholder="Gõ tên hoặc mã nhà xe để tìm..."
                    className="px-3 py-2 h-10 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Biển số xe (BKS)</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={platePart1}
                      onChange={(e) => setPlatePart1(e.target.value.toUpperCase())}
                      maxLength={4}
                      className="w-24 px-2.5 py-2 border rounded-md text-center uppercase font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="29C"
                    />
                    <span className="font-bold text-slate-500">-</span>
                    <input
                      type="text"
                      value={platePart2}
                      onChange={(e) => setPlatePart2(e.target.value.replace(/\D/g, ""))}
                      maxLength={3}
                      className="w-24 px-2.5 py-2 border rounded-md text-center font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="355"
                    />
                    <span className="font-bold text-slate-500">.</span>
                    <input
                      type="text"
                      value={platePart3}
                      onChange={(e) => setPlatePart3(e.target.value.replace(/\D/g, ""))}
                      maxLength={2}
                      className="w-20 px-2.5 py-2 border rounded-md text-center font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
                      placeholder="67"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Tên lái xe</label>
                  <input
                    type="text"
                    value={laiXeNameNgoai}
                    onChange={(e) => setLaiXeNameNgoai(e.target.value)}
                    className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="Nhập tên lái xe..."
                  />
                </div>
              </>
            )}

          </form>
        </div>

        <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl relative z-[50]">
          <button 
            type="button" 
            onClick={onClose} 
            className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white"
          >
            Hủy
          </button>
          <button 
            type="submit" 
            form="dieu-xe-form"
            disabled={isSubmitting}
            className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
            {isSubmitting ? "Đang lưu..." : "Xác nhận gán"}
          </button>
        </div>
    </FormModal>
  );
}