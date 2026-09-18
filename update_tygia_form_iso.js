const fs = require('fs');
let code = fs.readFileSync('C:/project2/src/app/(main)/ty-gia-tien-te/components/TyGiaTienTeFormModal.tsx', 'utf-8');

const isoOptionsStr = `
  { code: 'USD', name: 'Đô la Mỹ' },
  { code: 'EUR', name: 'Euro' },
  { code: 'JPY', name: 'Yên Nhật' },
  { code: 'CNY', name: 'Nhân dân tệ' },
  { code: 'KRW', name: 'Won Hàn Quốc' },
  { code: 'GBP', name: 'Bảng Anh' },
  { code: 'SGD', name: 'Đô la Singapore' },
  { code: 'THB', name: 'Baht Thái' },
  { code: 'VND', name: 'Đồng Việt Nam' }
`;

code = code.replace(
  'const schema = z.object({',
  `const ISO_CURRENCIES = [${isoOptionsStr}];\n\nconst schema = z.object({`
);

code = code.replace(
  `ghiChu: z.string().optional().nullable().or(z.literal(''))\n});`,
  `ghiChu: z.string().optional().nullable().or(z.literal(''))\n}).refine(data => data.loaiTienTe !== data.donViQuyDoi, { message: 'Đơn vị quy đổi không được trùng với loại tiền tệ', path: ['donViQuyDoi'] });`
);

code = code.replace(
  `<input type="text" step="" {...register("loaiTienTe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />`,
  `<select {...register("loaiTienTe")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
        <option value="">Chọn loại tiền tệ</option>
        {ISO_CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} - {c.name}</option>)}
      </select>`
);

code = code.replace(
  `<input type="text" {...register("donViQuyDoi")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500" />`,
  `<select {...register("donViQuyDoi")} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
        {ISO_CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} - {c.name}</option>)}
      </select>`
);

code = code.replace(
  `alert("Có lỗi xảy ra");`,
  `const err = await res.json(); alert(err.error || "Có lỗi xảy ra");`
)

fs.writeFileSync('C:/project2/src/app/(main)/ty-gia-tien-te/components/TyGiaTienTeFormModal.tsx', code, 'utf-8');
