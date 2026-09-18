const fs = require('fs');

// Update route.ts (POST)
let routeCode = fs.readFileSync('C:/project2/src/app/api/ty-gia-tien-te/route.ts', 'utf-8');
const duplicateCheckPost = `
    const duplicate = await prisma.tyGiaTienTe.findFirst({
      where: {
        loaiTienTe: body.loaiTienTe,
        donViQuyDoi: body.donViQuyDoi || "VND",
        ngayApDung: new Date(body.ngayApDung)
      }
    });
    if (duplicate) {
      return NextResponse.json(
        { error: \`Tỷ giá \${body.loaiTienTe}->\${body.donViQuyDoi || "VND"} ngày \${new Date(body.ngayApDung).toLocaleDateString("vi-VN")} đã tồn tại, vui lòng sửa bản ghi cũ thay vì tạo mới.\` },
        { status: 400 }
      );
    }
    
    const data = await prisma.tyGiaTienTe.create({`;
routeCode = routeCode.replace('const data = await prisma.tyGiaTienTe.create({', duplicateCheckPost);
fs.writeFileSync('C:/project2/src/app/api/ty-gia-tien-te/route.ts', routeCode, 'utf-8');

// Update [id]/route.ts (PATCH)
let routeIdCode = fs.readFileSync('C:/project2/src/app/api/ty-gia-tien-te/[id]/route.ts', 'utf-8');
const duplicateCheckPatch = `
    if (body.loaiTienTe || body.donViQuyDoi || body.ngayApDung) {
      const current = await prisma.tyGiaTienTe.findUnique({ where: { id } });
      if (current) {
        const loaiTienTe = body.loaiTienTe || current.loaiTienTe;
        const donViQuyDoi = body.donViQuyDoi || current.donViQuyDoi;
        const ngayApDung = body.ngayApDung ? new Date(body.ngayApDung) : current.ngayApDung;
        
        const duplicate = await prisma.tyGiaTienTe.findFirst({
          where: {
            loaiTienTe,
            donViQuyDoi,
            ngayApDung,
            id: { not: id }
          }
        });
        
        if (duplicate) {
          return NextResponse.json(
            { error: \`Tỷ giá \${loaiTienTe}->\${donViQuyDoi} ngày \${ngayApDung.toLocaleDateString("vi-VN")} đã tồn tại, vui lòng không sửa trùng lặp.\` },
            { status: 400 }
          );
        }
      }
    }

    const data = await prisma.tyGiaTienTe.update({`;
routeIdCode = routeIdCode.replace('const data = await prisma.tyGiaTienTe.update({', duplicateCheckPatch);
fs.writeFileSync('C:/project2/src/app/api/ty-gia-tien-te/[id]/route.ts', routeIdCode, 'utf-8');
