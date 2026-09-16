import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";

function generatePassword(length = 6) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let pwd = "";
  for (let i = 0; i < length; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd;
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    if ((session?.user as any)?.vaiTro !== 'admin') return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    const body = await req.json();

    let updateData: any = {};
    if (body.hoTen) updateData.hoTen = body.hoTen;
    if (body.vaiTro) updateData.vaiTro = body.vaiTro;
    if (body.trangThai) updateData.trangThai = body.trangThai;
    
    let rawPassword = null;
    if (body.resetPassword) {
      rawPassword = generatePassword();
      updateData.matKhauHash = await bcrypt.hash(rawPassword, 10);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: { id: true, email: true, hoTen: true, vaiTro: true, trangThai: true }
    });

    return NextResponse.json({ data: updated, tempPassword: rawPassword, message: "Cập nhật thành công" });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi hệ thống" }, { status: 500 });
  }
}
