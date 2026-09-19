"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  thangPhatSinh: z.string().min(1, "Không được để trống"),
  soPhieu: z.string().min(1, "Không được để trống"),
  ngaySua: z.string().min(1, "Không được để trống"),
  ngayThanhToan: z.string().optional().nullable().or(z.literal('')),
  xeId: z.coerce.number().optional().nullable().or(z.literal('')),
  romoocId: z.coerce.number().optional().nullable().or(z.literal('')),
  loaiSuaChua: z.string().optional().nullable().or(z.literal('')),
  noiSuaChua: z.string().optional().nullable().or(z.literal('')),
  tenHangMuc: z.string().min(1, "Không được để trống"),
  soLuong: z.coerce.number(),
  donGia: z.coerce.number(),
  thanhTien: z.coerce.number().optional().nullable().or(z.literal('')),
  ghiChu: z.string().optional().nullable().or(z.literal(''))
});

export default function ThaySuaChuaFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [xeOptions, setXeOptions] = useState<any[]>([]);
  const [romoocOptions, setRomoocOptions] = useState<any[]>([]);

  const { register, handleSubmit, formState: { errors }, reset, control, watch, setValue } = useForm<any>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (isOpen) {
      fetch('/api/xe?limit=1000').then(res => res.json()).then(json => {
        if(json.data) setXeOptions(json.data.map((x: any) => ({ value: String(x.id), label: x.bienSoXe })));
      });
      fetch('/api/ro-mooc?limit=1000').then(res => res.json()).then(json => {
        if(json.data) setRomoocOptions(json.data.map((x: any) => ({ value: String(x.id), label: x.bienSoRoMooc })));
      });
    }
  }, [isOpen]);

  const soLuong = watch("soLuong");
  const donGia = watch("donGia");

  useEffect(() => {
    if (soLuong && donGia) {
      const calc = parseFloat(soLuong) * parseFloat(donGia);
      if (!isNaN(calc)) setValue("thanhTien", calc);
    }
  }, [soLuong, donGia, setValue]);

  useEffect(() => {
    if (initialData) {
      reset({
        thangPhatSinh: initialData?.thangPhatSinh ? (typeof initialData.thangPhatSinh === 'string' && initialData.thangPhatSinh.includes('T') ? initialData.thangPhatSinh.split('T')[0] : initialData.thangPhatSinh) : "",
      soPhieu: initialData?.soPhieu ? (typeof initialData.soPhieu === 'string' && initialData.soPhieu.includes('T') ? initialData.soPhieu.split('T')[0] : initialData.soPhieu) : "",
      ngaySua: initialData?.ngaySua ? (typeof initialData.ngaySua === 'string' && initialData.ngaySua.includes('T') ? initialData.ngaySua.split('T')[0] : initialData.ngaySua) : "",
      ngayThanhToan: initialData?.ngayThanhToan ? (typeof initialData.ngayThanhToan === 'string' && initialData.ngayThanhToan.includes('T') ? initialData.ngayThanhToan.split('T')[0] : initialData.ngayThanhToan) : "",
      xeId: initialData?.xeId ? (typeof initialData.xeId === 'string' && initialData.xeId.includes('T') ? initialData.xeId.split('T')[0] : initialData.xeId) : "",
      romoocId: initialData?.romoocId ? (typeof initialData.romoocId === 'string' && initialData.romoocId.includes('T') ? initialData.romoocId.split('T')[0] : initialData.romoocId) : "",
      loaiSuaChua: initialData?.loaiSuaChua ? (typeof initialData.loaiSuaChua === 'string' && initialData.loaiSuaChua.includes('T') ? initialData.loaiSuaChua.split('T')[0] : initialData.loaiSuaChua) : "",
      noiSuaChua: initialData?.noiSuaChua ? (typeof initialData.noiSuaChua === 'string' && initialData.noiSuaChua.includes('T') ? initialData.noiSuaChua.split('T')[0] : initialData.noiSuaChua) : "",
      tenHangMuc: initialData?.tenHangMuc ? (typeof initialData.tenHangMuc === 'string' && initialData.tenHangMuc.includes('T') ? initialData.tenHangMuc.split('T')[0] : initialData.tenHangMuc) : "",
      soLuong: initialData?.soLuong ? (typeof initialData.soLuong === 'string' && initialData.soLuong.includes('T') ? initialData.soLuong.split('T')[0] : initialData.soLuong) : "",
      donGia: initialData?.donGia ? (typeof initialData.donGia === 'string' && initialData.donGia.includes('T') ? initialData.donGia.split('T')[0] : initialData.donGia) : "",
      thanhTien: initialData?.thanhTien ? (typeof initialData.thanhTien === 'string' && initialData.thanhTien.includes('T') ? initialData.thanhTien.split('T')[0] : initialData.thanhTien) : "",
      ghiChu: initialData?.ghiChu ? (typeof initialData.ghiChu === 'string' && initialData.ghiChu.includes('T') ? initialData.ghiChu.split('T')[0] : initialData.ghiChu) : ""
      });
    } else {
      reset();
    }
  }, [initialData, reset]);

  if (!isOpen) return null;

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      if (data.ngaySua) data.ngaySua = new Date(data.ngaySua).toISOString();
      if (data.ngayThanhToan) data.ngayThanhToan = new Date(data.ngayThanhToan).toISOString();
      
      const url = initialData ? `/api/thay-sua-chua/${initialData.id}` : `/api/thay-sua-chua`;
      const method = initialData ? "PATCH" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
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
      title={initialData ? "Cập nhật thay thế sửa chữa" : "Thêm thay thế sửa chữa mới"}
    >
      <div className="p-6">
        <form id="thay-sua-chua-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
    <div>
      <label className="block text-sm font-medium mb-1">Tháng phát sinh *</label>
      <input type="text" step="" {...register("thangPhatSinh")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.thangPhatSinh && <span className="text-red-500 text-xs">{String(errors.thangPhatSinh.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Số phiếu *</label>
      <input type="text" step="" {...register("soPhieu")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.soPhieu && <span className="text-red-500 text-xs">{String(errors.soPhieu.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Ngày sửa *</label>
      <input type="date" step="" {...register("ngaySua")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.ngaySua && <span className="text-red-500 text-xs">{String(errors.ngaySua.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Ngày thanh toán</label>
      <input type="date" step="" {...register("ngayThanhToan")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.ngayThanhToan && <span className="text-red-500 text-xs">{String(errors.ngayThanhToan.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Xe</label>
      <Controller
        control={control}
        name="xeId"
        render={({ field }) => (
          <select {...field} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
            <option value="">Chọn xe...</option>
            {xeOptions.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      />
      {errors.xeId && <span className="text-red-500 text-xs">{String(errors.xeId.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Rơ-mooc</label>
      <Controller
        control={control}
        name="romoocId"
        render={({ field }) => (
          <select {...field} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
            <option value="">Chọn rơ-mooc...</option>
            {romoocOptions.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      />
      {errors.romoocId && <span className="text-red-500 text-xs">{String(errors.romoocId.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Loại sửa chữa</label>
      <input type="text" step="" {...register("loaiSuaChua")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.loaiSuaChua && <span className="text-red-500 text-xs">{String(errors.loaiSuaChua.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Nơi sửa chữa</label>
      <input type="text" step="" {...register("noiSuaChua")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.noiSuaChua && <span className="text-red-500 text-xs">{String(errors.noiSuaChua.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Tên hạng mục *</label>
      <input type="text" step="" {...register("tenHangMuc")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.tenHangMuc && <span className="text-red-500 text-xs">{String(errors.tenHangMuc.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Số lượng *</label>
      <input type="number" step="any" {...register("soLuong")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.soLuong && <span className="text-red-500 text-xs">{String(errors.soLuong.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Đơn giá *</label>
      <input type="number" step="any" {...register("donGia")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.donGia && <span className="text-red-500 text-xs">{String(errors.donGia.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Thành tiền</label>
      <input type="number" step="any" {...register("thanhTien")} className="w-full px-3 py-2 border rounded-lg bg-gray-50 focus:outline-none" />
      {errors.thanhTien && <span className="text-red-500 text-xs">{String(errors.thanhTien.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Ghi chú</label>
      <input type="text" step="" {...register("ghiChu")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.ghiChu && <span className="text-red-500 text-xs">{String(errors.ghiChu.message)}</span>}
    </div>
          </div>
        </form>
      </div>

      <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">Hủy</button>
        <button type="submit" form="thay-sua-chua-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}

