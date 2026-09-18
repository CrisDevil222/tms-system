
const fs = require("fs");
const path = "C:/project2/src/app/(main)/ty-gia-tien-te/components/TyGiaTienTeFormModal.tsx";
let content = fs.readFileSync(path, "utf-8");

content = content.replace(
  "tyGia: z.coerce.number(),",
  "tyGia: z.coerce.number(),\n  donViQuyDoi: z.string().optional().nullable().or(z.literal('')),"
);

content = content.replace(
  "tyGia: initialData?.tyGia ? (typeof initialData.tyGia === 'string' && initialData.tyGia.includes('T') ? initialData.tyGia.split('T')[0] : initialData.tyGia) : \"\",",
  "tyGia: initialData?.tyGia ? (typeof initialData.tyGia === 'string' && initialData.tyGia.includes('T') ? initialData.tyGia.split('T')[0] : initialData.tyGia) : \"\",\n      donViQuyDoi: initialData?.donViQuyDoi || \"VND\","
);

content = content.replace(
  `<div>
      <label className="block text-sm font-medium mb-1">Ngày áp dụng *</label>`,
  `<div>
      <label className="block text-sm font-medium mb-1">Đơn vị quy đổi</label>
      <input type="text" {...register("donViQuyDoi")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />
      {errors.donViQuyDoi && <span className="text-red-500 text-xs">{String(errors.donViQuyDoi.message)}</span>}
    </div>
    <div>
      <label className="block text-sm font-medium mb-1">Ngày áp dụng *</label>`
);

fs.writeFileSync(path, content, "utf-8");

