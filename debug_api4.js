const fs = require('fs');
const path = 'C:/project2/src/app/api/users/route.ts';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/if \(\(session\?\.user as any\)\?\.vaiTro !== 'admin'\) return NextResponse\.json\(\{ error: "Forbidden" \}, \{ status: 403 \}\);/g, "// Auth bypassed for debug");
fs.writeFileSync(path, content, 'utf8');
