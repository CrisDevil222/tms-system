const fs = require('fs');
let code = fs.readFileSync('c:/project2/src/app/(main)/dieu-xe/page.tsx', 'utf8');

// 1. Change tenKhachHang to maKhachHang
code = code.replace(/accessor\("tenKhachHang"/g, 'accessor("maKhachHang"');

// 2. Fix mojibake
code = code.replace(/MA.lA'/g, 'Mã lô');
code = code.replace(/KhA.ch hA.ng/g, 'Khách hàng');
code = code.replace(/NgA.y kAco v\.\?/g, 'Ngày kéo về');
code = code.replace(/NgA.y kAco v\?/g, 'Ngày kéo về');
code = code.replace(/Loi Cont/g, 'Loại Cont');
code = code.replace(/\?im `A3ng tr/g, 'Điểm đóng trả');
code = code.replace(/TA.i x/g, 'Tài xế');
code = code.replace(/Thao tA.c/g, 'Thao tác');
code = code.replace(/S-a gA.n xe/g, 'Sửa gán xe');
code = code.replace(/GA.n xe/g, 'Gán xe');
code = code.replace(/\?i\?u xe/g, 'Điều xe');
code = code.replace(/\?i\?u hA.nh/g, 'Điều hành');
code = code.replace(/S` lA' hA.ng hin th</g, 'Số lô hàng hiển thị');
code = code.replace(/L\?c:/g, 'Lọc:');
code = code.replace(/Cha gA.n xe/g, 'Chưa gán xe');
code = code.replace(/\?A gA.n xe/g, 'Đã gán xe');
code = code.replace(/Tt c/g, 'Tất cả');
code = code.replace(/TA.m kim\.\.\./g, 'Tìm kiếm...');
code = code.replace(/R-mooc/g, 'Rơ-mooc');

fs.writeFileSync('c:/project2/src/app/(main)/dieu-xe/page.tsx', code, 'utf8');