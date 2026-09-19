const fs = require('fs');
const path = 'C:/project2/src/components/ui/Sidebar.tsx';
if (fs.existsSync(path)) {
    let content = fs.readFileSync(path, 'utf8');
    content = content.replace("Dang xu?t", "Đăng xuất");
    fs.writeFileSync(path, content, 'utf8');
}
