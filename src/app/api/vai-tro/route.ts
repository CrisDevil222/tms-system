import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    const vaiTros = await prisma.vaiTro.findMany({
      orderBy: { createdAt: 'asc' },
      include: {
        _count: {
          select: { users: true }
        }
      }
    });
    const result = vaiTros.map(({ _count, ...v }) => ({
      ...v,
      soNguoiDung: _count.users
    }));
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lấy danh sách vai trò" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });
    }
    const { tenVaiTro, moTa } = await req.json();
    if (!tenVaiTro) return NextResponse.json({ error: "Tên vai trò không được để trống" }, { status: 400 });

    const newVaiTro = await prisma.vaiTro.create({
      data: { tenVaiTro, moTa }
    });

    // Auto-create PhanQuyen rows with false for all ChucNang
    const chucNangs = await prisma.chucNang.findMany();
    if (chucNangs.length > 0) {
      await prisma.phanQuyen.createMany({
        data: chucNangs.map(cn => ({
          vaiTroId: newVaiTro.id,
          chucNangId: cn.id,
        }))
      });
    }

    return NextResponse.json({ ...newVaiTro, soNguoiDung: 0 });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: "Tên vai trò đã tồn tại" }, { status: 400 });
    }
    return NextResponse.json({ error: "Lỗi tạo vai trò mới" }, { status: 500 });
  }
}

