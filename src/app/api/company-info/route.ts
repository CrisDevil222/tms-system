import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || (session.user as any).vaiTro !== 'admin') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let info = await prisma.thongTinCongTy.findUnique({ where: { id: 1 } });
    if (!info) {
      info = await prisma.thongTinCongTy.create({
        data: { tenCongTy: "Công ty Demo" }
      });
    }

    return NextResponse.json(info);
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lấy thông tin công ty" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || (session.user as any).vaiTro !== 'admin') {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await req.json();
    const info = await prisma.thongTinCongTy.upsert({
      where: { id: 1 },
      update: {
        tenCongTy: data.tenCongTy,
        diaChi: data.diaChi,
        maSoThue: data.maSoThue,
        soDienThoai: data.soDienThoai,
        email: data.email,
        logoUrl: data.logoUrl
      },
      create: {
        id: 1,
        tenCongTy: data.tenCongTy,
        diaChi: data.diaChi,
        maSoThue: data.maSoThue,
        soDienThoai: data.soDienThoai,
        email: data.email,
        logoUrl: data.logoUrl
      }
    });

    return NextResponse.json(info);
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lưu thông tin công ty" }, { status: 500 });
  }
}

