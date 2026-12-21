"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  loaiCont: z.string().min(1, "Không được để trống"),
  giaCuoc: z.coerce.number(),
  ngayApDung: z.string().optional().nullable().or(z.literal('')),
  ghiChu: z.string().optional().nullable().or(z.literal(''))
});

export default function GiaCuocVoContFormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [xeOptions, setXeOptions] = useState<any[]>([]);

  const { register, handleSubmit, formState: { errors }, reset, control, watch, setValue } = useForm<any>({
    resolver: zodResolver(schema),
  });

  

  useEffect(() => {
    if (initialData) {
      reset({
        loaiCont: initialData?.loaiCont ? (typeof initialData.loaiCont === 'string' && initialData.loaiCont.includes('T') ? initialData.loaiCont.split('T')[0] : initialData.loaiCont) : "",
      giaCuoc: initialData?.giaCuoc ? (typeof initialData.giaCuoc === 'string' && initialData.giaCuoc.includes('T') ? initialData.giaCuoc.split('T')[0] : initialData.giaCuoc) : "",
      ngayApDung: initialData?.ngayApDung ? (typeof initialData.ngayApDung === 'string' && initialData.ngayApDung.includes('T') ? initialData.ngayApDung.split('T')[0] : initialData.ngayApDung) : "",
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
      if (data.ngayApDung) data.ngayApDung = new Date(data.ngayApDung).toISOString();
      
      const url = initialData ? `/api/gia-cuoc-vo-cont/${initialData.id}` : `/api/gia-cuoc-vo-cont`;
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
        alert("Có lỗi xảy ra");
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
      title={initialData ? "Cập nhật giá cước vỏ container" : "Thêm giá cước vỏ container mới"}
    >
      <div className="p-6">
        <form id="gia-cuoc-vo-cont-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
    <div>
      <label className="block text-sm font-medium mb-1">Loại cont *</label>
      <select {...register("loaiCont")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
        <option value="">Chọn loại cont</option>
        <option value="20DC">20DC</option>
        <option value="40DC">40DC</option>
        <option value="40HC">40HC</option>
        <option value="45HC">45HC</option>
        <option value="40OT">40OT</option>
        <option value="20OT">20OT</option>
        <option value="40FR">40FR</option>
        <option value="20FR">20FR</option>
        <option value="40RF">40RF</option>
        <option value="20RF">20RF</option>
        <option value="40Tank">40Tank</option>
        <option value="20Tank">20Tank</option>
        <option value="1.25T">1.25T</option>
        <option value="2.5T">2.5T</option>
        <option value="3.5T">3.5T</option>
        <option value="5T">5T</option>
        <option value="7T">7T</option>
        <option value="8T">8T</option>
        <option value="khac">khac</option>
      </select>
      {errors.loaiCont && <span className="text-red-500 text-xs">{String(errors.loaiCont.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Giá cước *</label>
      <input type="number" step="any" {...register("giaCuoc")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.giaCuoc && <span className="text-red-500 text-xs">{String(errors.giaCuoc.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Ngày áp dụng</label>
      <input type="date" step="" {...register("ngayApDung")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.ngayApDung && <span className="text-red-500 text-xs">{String(errors.ngayApDung.message)}</span>}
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
        <button type="submit" form="gia-cuoc-vo-cont-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}

