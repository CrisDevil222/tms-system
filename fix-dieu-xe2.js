const fs = require('fs');
let code = fs.readFileSync('c:/project2/src/app/(main)/dieu-xe/page.tsx', 'utf8');

code = code.replace(/columnHelper\.accessor\("maLo", \{ header: "[^"]*"/, 'columnHelper.accessor("maLo", { header: "Mã lô"');
code = code.replace(/columnHelper\.accessor\("maKhachHang", \{ header: "[^"]*"/, 'columnHelper.accessor("maKhachHang", { header: "Khách hàng"');
code = code.replace(/columnHelper\.accessor\("ngayKeoVe", \{ header: "[^"]*"/, 'columnHelper.accessor("ngayKeoVe", { header: "Ngày kéo về"');
code = code.replace(/columnHelper\.accessor\("loaiCont", \{ header: "[^"]*"/, 'columnHelper.accessor("loaiCont", { header: "Loại Cont"');
code = code.replace(/columnHelper\.accessor\("diemDongTraHang", \{ header: "[^"]*"/, 'columnHelper.accessor("diemDongTraHang", { header: "Điểm đóng trả"');
code = code.replace(/columnHelper\.accessor\("laiXeName", \{ header: "[^"]*"/, 'columnHelper.accessor("laiXeName", { header: "Tài xế"');
code = code.replace(/id: "actions",\s*header: "[^"]*"/, 'id: "actions",\n      header: "Thao tác"');

code = code.replace(/isAssigned \? "[^"]*" : "[^"]*"/, 'isAssigned ? "Sửa gán xe" : "Gán xe"');
code = code.replace(/title="[^"]*"\s*breadcrumbs/g, 'title="Điều xe" \n        breadcrumbs');
code = code.replace(/label:\s*"\?i\?u hAnh"/, 'label: "Điều hành"');
code = code.replace(/label:\s*"\?i\?u xe"/, 'label: "Điều xe"');
code = code.replace(/<div className="text-sm text-gray-500 font-medium">[^<]*<\/div>/, '<div className="text-sm text-gray-500 font-medium">Số lô hàng hiển thị</div>');
code = code.replace(/<span className="text-sm font-medium">[^<]*<\/span>/, '<span className="text-sm font-medium">Lọc:</span>');

code = code.replace(/<option value="chua_gan_xe">[^<]*<\/option>/, '<option value="chua_gan_xe">Chưa gán xe</option>');
code = code.replace(/<option value="da_gan_xe">[^<]*<\/option>/, '<option value="da_gan_xe">Đã gán xe</option>');
code = code.replace(/<option value="tat_ca">[^<]*<\/option>/, '<option value="tat_ca">Tất cả</option>');
code = code.replace(/placeholder="[^"]*"/, 'placeholder="Tìm kiếm..."');

fs.writeFileSync('c:/project2/src/app/(main)/dieu-xe/page.tsx', code, 'utf8');