const fs = require('fs');
const path = require('path');

const m = {
  name: 'XuatKho',
  route: 'xuat-kho',
  title: 'Xuất kho',
  fields: [
    { name: 'vatTuId', label: 'Vật tư', type: 'select_vattu', required: true },
    { name: 'ngayXuat', label: 'Ngày xuất', type: 'date', required: true },
    { name: 'soLuong', label: 'Số lượng', type: 'number', required: true },
    { name: 'xeId', label: 'Xe', type: 'select_xe', required: false },
    { name: 'nguoiNhan', label: 'Người nhận', type: 'text', required: false },
    { name: 'lyDoXuat', label: 'Lý do xuất', type: 'text', required: false },
    { name: 'ghiChu', label: 'Ghi chú', type: 'text', required: false },
  ]
};

function generateFormModal(m) {
  let zods = m.fields.map(f => {
    let z = `z.string()`;
    if (f.type === 'number') z = `z.coerce.number()`;
    if (f.type === 'date') z = `z.string()`;
    if (f.type === 'select_xe' || f.type === 'select_vattu') z = `z.coerce.number()`;
    
    if (!f.required) z += `.optional().nullable().or(z.literal(''))`;
    else if (f.type !== 'number' && f.type !== 'select_xe' && f.type !== 'select_vattu') z += `.min(1, "Không được để trống")`;
    return `${f.name}: ${z}`;
  }).join(',\n  ');

  let defaultValues = m.fields.map(f => {
    let val = `""`;
    if (f.type === 'number') val = `""`;
    return `${f.name}: initialData?.${f.name} ? (typeof initialData.${f.name} === 'string' && initialData.${f.name}.includes('T') ? initialData.${f.name}.split('T')[0] : initialData.${f.name}) : ${val}`;
  }).join(',\n      ');

  let inputs = m.fields.map(f => {
    if (f.type === 'select_xe') {
      return `
    <div>
      <label className="block text-sm font-medium mb-1">Xe${f.required ? ' *' : ''}</label>
      <Controller
        control={control}
        name="xeId"
        render={({ field }) => (
          <select {...field} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white" disabled={!!initialData}>
            <option value="">Chọn xe...</option>
            {xeOptions.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      />
      {errors.xeId && <span className="text-red-500 text-xs">{String(errors.xeId.message)}</span>}
    </div>`;
    }
    if (f.type === 'select_vattu') {
      return `
    <div>
      <label className="block text-sm font-medium mb-1">Vật tư${f.required ? ' *' : ''}</label>
      <Controller
        control={control}
        name="vatTuId"
        render={({ field }) => (
          <select {...field} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white" disabled={!!initialData}>
            <option value="">Chọn vật tư...</option>
            {vatTuOptions.map((o: any) => <option key={o.value} value={o.value}>{o.label} (Tồn: {o.ton})</option>)}
          </select>
        )}
      />
      {errors.vatTuId && <span className="text-red-500 text-xs">{String(errors.vatTuId.message)}</span>}
    </div>`;
    }
    
    const disabledAttr = (f.name === 'soLuong') ? 'disabled={!!initialData}' : '';
    
    return `
    <div>
      <label className="block text-sm font-medium mb-1">${f.label}${f.required ? ' *' : ''}</label>
      <input type="${f.type === 'date' ? 'date' : (f.type === 'number' ? 'number' : 'text')}" step="${f.type === 'number' ? 'any' : ''}" {...register("${f.name}")} ${disabledAttr} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100" />
      {errors.${f.name} && <span className="text-red-500 text-xs">{String(errors.${f.name}.message)}</span>}
    </div>`;
  }).join('');

  return `"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  ${zods}
});

export default function ${m.name}FormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [xeOptions, setXeOptions] = useState<any[]>([]);
  const [vatTuOptions, setVatTuOptions] = useState<any[]>([]);

  const { register, handleSubmit, formState: { errors }, reset, control, watch, setValue } = useForm<any>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (isOpen) {
      fetch('/api/xe?limit=1000').then(res => res.json()).then(json => {
        if(json.data) setXeOptions(json.data.map((x: any) => ({ value: String(x.id), label: x.bienSoXe })));
      });
      fetch('/api/vat-tu-phu-tung?limit=1000').then(res => res.json()).then(json => {
        if(json.data) setVatTuOptions(json.data.map((x: any) => ({ value: String(x.id), label: x.tenVatTu, ton: x.soLuongTon })));
      });
    }
  }, [isOpen]);

  useEffect(() => {
    if (initialData) {
      reset({
        ${defaultValues}
      });
    } else {
      reset();
    }
  }, [initialData, reset]);

  if (!isOpen) return null;

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      ${m.fields.filter(f => f.type === 'date').map(f => `if (data.${f.name}) data.${f.name} = new Date(data.${f.name}).toISOString();`).join('\n      ')}
      
      const url = initialData ? \`/api/${m.route}/\${initialData.id}\` : \`/api/${m.route}\`;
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
      title={initialData ? "Cập nhật ${m.title.toLowerCase()}" : "Thêm ${m.title.toLowerCase()} mới"}
    >
      <div className="p-6">
        {initialData && <div className="mb-4 text-sm text-amber-600 bg-amber-50 p-2 rounded">Chỉ có thể sửa đổi thông tin văn bản. Không thể đổi vật tư hay số lượng sau khi xuất, vui lòng xóa và tạo lại nếu sai.</div>}
        <form id="${m.route}-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${inputs}
          </div>
        </form>
      </div>

      <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">Hủy</button>
        <button type="submit" form="${m.route}-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}
`;
}

const uiCompDir = path.join('C:/project2/src/app/(main)', m.route, 'components');
const targetFile = path.join(uiCompDir, m.name + 'FormModal.tsx');

// Explicit UTF-8 encoding
fs.writeFileSync(targetFile, generateFormModal(m), { encoding: 'utf8' });
console.log("XuatKhoFormModal.tsx generated with UTF-8.");

// Read and print verification
const content = fs.readFileSync(targetFile, { encoding: 'utf8' });
const lines = content.split('\n');
const verifyTerms = ["Thêm", "Vật tư", "Số lượng", "Lý do xuất", "xuất kho mới"];

console.log("\n--- Verification ---");
lines.forEach((line, index) => {
  if (verifyTerms.some(term => line.includes(term))) {
    console.log(`Line ${index + 1}: ${line.trim()}`);
  }
});

