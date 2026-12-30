import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const isAllowed = await checkPermission("xuat_kho", "sua");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const id = parseInt((await params).id, 10);
    const body = await req.json();

    // Sửa xuất kho phức tạp vì liên quan tồn kho -> tạm thời cho phép sửa thông tin text, không cho sửa vatTuId và soLuong để đảm bảo tính toàn vẹn (hoặc hoàn lại rồi xuất mới, ở đây đơn giản hóa chỉ update các trường text)
    const { vatTuId, soLuong, ...updateData } = body;

    const data = await prisma.xuatKho.update({
      where: { id },
      data: updateData
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const isAllowed = await checkPermission("xuat_kho", "xoa");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const id = parseInt((await params).id, 10);

    await prisma.$transaction(async (tx) => {
      const phieu = await tx.xuatKho.findUnique({ where: { id } });
      if (phieu) {
        await tx.vatTuPhuTung.update({
          where: { id: phieu.vatTuId },
          data: { soLuongTon: { increment: phieu.soLuong } }
        });
        await tx.xuatKho.delete({ where: { id } });
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa" }, { status: 500 });
  }
}
