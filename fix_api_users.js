const fs = require('fs');
const path = 'C:/project2/src/app/api/users/route.ts';

let content = `import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";

function generatePassword(length = 10) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let pwd = "";
  for (let i = 0; i < length; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd;
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();
    if ((session?.user as any)?.vaiTro !== 'admin') return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const searchParams = req.nextUrl.searchParams;
    const search = searchParams.get("search") || "";
    
    const users = await prisma.user.findMany({
      where: search ? {
        OR: [
          { email: { contains: search } },
          { hoTen: { contains: search } }
        ]
      } : undefined,
      select: { id: true, email: true, hoTen: true, vaiTro: true, vaiTroId: true, vaiTroRef: { select: { tenVaiTro: true } }, trangThai: true, createdAt: true },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({ data: users });
  } catch (error: any) { 
    console.error("API GET USER ERROR:", error);
    return NextResponse.json({ error: error.message || "Lỗi hệ thống" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    if ((session?.user as any)?.vaiTro !== 'admin') return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const existing = await prisma.user.findUnique({ where: { email: body.email } });
    if (existing) return NextResponse.json({ error: "Email đã tồn tại" }, { status: 400 });

    const rawPassword = generatePassword(10);
    const hash = await bcrypt.hash(rawPassword, 10);

    const newUser = await prisma.user.create({
      data: {
        email: body.email,
        hoTen: body.hoTen,
        vaiTro: body.vaiTro || "nhan_vien",
        vaiTroId: body.vaiTroId || null,
        trangThai: body.trangThai || "hoat_dong",
        matKhauHash: hash
      },
      select: { id: true, email: true, hoTen: true, vaiTro: true, trangThai: true }
    });

    return NextResponse.json({ data: newUser, tempPassword: rawPassword, message: "Tạo tài khoản thành công" });
  } catch (error: any) {
    console.error("API POST USER ERROR:", error);
    return NextResponse.json({ error: error.message || "Lỗi hệ thống" }, { status: 500 });
  }
}
`;

fs.writeFileSync(path, content, 'utf8');
