import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = parseInt((await params).id);
    const { tenVaiTro, moTa } = await req.json();

    const current = await prisma.vaiTro.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Không tìm thấy vai trò" }, { status: 404 });
    
    // Check if it's system role and they are trying to rename it. Actually, changing name of system role might be blocked.
    // For simplicity, we just allow updating tenVaiTro, moTa.
    const updated = await prisma.vaiTro.update({
      where: { id },
      data: { tenVaiTro, moTa }
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    if (error.code === 'P2002') return NextResponse.json({ error: "Tên vai trò đã tồn tại" }, { status: 400 });
    return NextResponse.json({ error: "Lỗi cập nhật vai trò" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const id = parseInt((await params).id);

    const current = await prisma.vaiTro.findUnique({ 
      where: { id },
      include: { _count: { select: { users: true } } }
    });

    if (!current) return NextResponse.json({ error: "Không tìm thấy vai trò" }, { status: 404 });
    if (current.laHeThong) return NextResponse.json({ error: "Không thể xóa vai trò hệ thống" }, { status: 400 });
    if (current._count.users > 0) return NextResponse.json({ error: "Không thể xóa vai trò đang có người dùng" }, { status: 400 });

    // Xóa phân quyền trước
    await prisma.phanQuyen.deleteMany({ where: { vaiTroId: id } });
    // Xóa vai trò
    await prisma.vaiTro.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa vai trò" }, { status: 500 });
  }
}
