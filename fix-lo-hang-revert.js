const fs = require('fs');
let code = fs.readFileSync('c:/project2/src/app/(main)/lo-hang/components/LoHangTable.tsx', 'utf8');

code = code.replace(/columnHelper\.accessor\("maKhachHang"/, 'columnHelper.accessor("tenKhachHang"');

fs.writeFileSync('c:/project2/src/app/(main)/lo-hang/components/LoHangTable.tsx', code, 'utf8');