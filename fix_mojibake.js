const fs = require('fs');
const file = 'C:/project2/src/app/(main)/khach-hang/page.tsx';
let content = fs.readFileSync(file, 'utf8');

const regexHeader = /<PageHeader title="[^"]*">/;
content = content.replace(regexHeader, '<PageHeader title="Quản lý Khách Hàng">');

const regexPlaceholder = /placeholder="[^"]*"/;
content = content.replace(regexPlaceholder, 'placeholder="Tìm kiếm..."');

// find ThAm m>i or whatever is next to Plus icon
const plusRegex = /<Plus className="w-4 h-4" \/>[\s\S]*?<\/button>/;
content = content.replace(plusRegex, '<Plus className="w-4 h-4" /> Thêm mới\n            </button>');

fs.writeFileSync(file, content, 'utf8');
