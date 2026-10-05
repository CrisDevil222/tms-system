const fs = require('fs');
let text = fs.readFileSync('c:/project2/src/app/(main)/lo-hang/components/LoHangTable.tsx', 'utf8');

text = text.replace(/header:\s*"Ng.*y k.*ho.*ch"/g, 'header: "Ngày kế hoạch"');
text = text.replace(/header:\s*"Gi.*k.*ho.*ch"/g, 'header: "Giờ kế hoạch"');
text = text.replace(/header:\s*"T.*n KH"/g, 'header: "Tên KH"');
text = text.replace(/header:\s*"Tr.*ng th.*i"/g, 'header: "Trạng thái"');
text = text.replace(/header:\s*"H.*ng h.*a"/g, 'header: "Hàng hóa"');
text = text.replace(/header:\s*"Ma l.*"/g, 'header: "Mã lô"');
text = text.replace(/header:\s*"Lo.*i Cont"/g, 'header: "Loại Cont"');
text = text.replace(/header:\s*"Lo.*i xe"/g, 'header: "Loại xe"');
text = text.replace(/header:\s*"Thao t.*c"/g, 'header: "Thao tác"');

text = text.replace(/"xe_dau_keo"\s*\?\s*"Xe d.*u k.*o"/g, '"xe_dau_keo" ? "Xe đầu kéo"');
text = text.replace(/"xe_tai"\s*\?\s*"Xe t.*i"/g, '"xe_tai" ? "Xe tải"');

text = text.replace(/>\s*Ch.*nh s.*a\s*</g, '> Chỉnh sửa <');
text = text.replace(/>\s*X.*a\s*</g, '> Xóa <');
text = text.replace(/>\s*In l.*nh\s*</g, '> In lệnh <');
text = text.replace(/>\s*Xem chi ti.*t\s*</g, '> Xem chi tiết <');

fs.writeFileSync('c:/project2/src/app/(main)/lo-hang/components/LoHangTable.tsx', text, 'utf8');