import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const isAllowed = await checkPermission("ty_gia_tien_te", "sua");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const id = parseInt((await params).id, 10);
    const body = await req.json();

    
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
            { error: `Tỷ giá ${loaiTienTe}->${donViQuyDoi} ngày ${ngayApDung.toLocaleDateString("vi-VN")} đã tồn tại, vui lòng không sửa trùng lặp.` },
            { status: 400 }
          );
        }
      }
    }

    const data = await prisma.tyGiaTienTe.update({
      where: { id },
      data: body
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const isAllowed = await checkPermission("ty_gia_tien_te", "xoa");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const id = parseInt((await params).id, 10);

    await prisma.tyGiaTienTe.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa" }, { status: 500 });
  }
}
