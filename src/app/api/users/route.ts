import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { auth } from "@/auth";
import { normalizeCompanyEmail } from "@/lib/emailDomain";
import { encryptExportPassword } from "@/lib/passwordCrypto";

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
      select: {
        id: true,
        email: true,
        hoTen: true,
        vaiTro: true,
        vaiTroId: true,
        vaiTroRef: { select: { tenVaiTro: true, laHeThong: true } },
        trangThai: true,
        createdAt: true,
        _count: { select: { phanQuyenRieng: true } },
      },
      orderBy: { createdAt: "desc" }
    });

    const data = users.map(({ _count, ...u }) => ({
      ...u,
      soQuyenRieng: _count.phanQuyenRieng,
    }));

    return NextResponse.json({ data });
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
    const normalized = normalizeCompanyEmail(String(body.email || ""));
    if (normalized.error || !normalized.email) {
      return NextResponse.json({ error: normalized.error || "Email không hợp lệ" }, { status: 400 });
    }
    const finalEmail = normalized.email;

    const existing = await prisma.user.findUnique({ where: { email: finalEmail } });
    if (existing) return NextResponse.json({ error: "Email đã tồn tại" }, { status: 400 });

    if (body.matKhau && String(body.matKhau).length < 6) {
      return NextResponse.json({ error: "Mật khẩu phải có ít nhất 6 ký tự" }, { status: 400 });
    }

    let resolvedVaiTroId: number | null = body.vaiTroId ? Number(body.vaiTroId) : null;
    let resolvedVaiTro = body.vaiTro || "nhan_vien";
    if (resolvedVaiTroId && !Number.isNaN(resolvedVaiTroId)) {
      const role = await prisma.vaiTro.findUnique({ where: { id: resolvedVaiTroId } });
      if (!role) {
        return NextResponse.json({ error: "Vai trò không tồn tại" }, { status: 400 });
      }
      resolvedVaiTroId = role.id;
      resolvedVaiTro = role.laHeThong ? "admin" : "nhan_vien";
    } else {
      resolvedVaiTroId = null;
    }

    const rawPassword = body.matKhau || generatePassword(10);
    const hash = await bcrypt.hash(rawPassword, 10);
    const matKhauEnc = encryptExportPassword(rawPassword);

    const newUser = await prisma.user.create({
      data: {
        email: finalEmail,
        hoTen: String(body.hoTen || "").trim(),
        vaiTro: resolvedVaiTro,
        vaiTroId: resolvedVaiTroId,
        trangThai: body.trangThai || "hoat_dong",
        matKhauHash: hash,
        matKhauEnc,
      },
      select: { id: true, email: true, hoTen: true, vaiTro: true, vaiTroId: true, trangThai: true }
    });

    return NextResponse.json({ data: newUser, tempPassword: rawPassword, message: "Tạo tài khoản thành công" });
  } catch (error: any) {
    console.error("API POST USER ERROR:", error);
    return NextResponse.json({ error: error.message || "Lỗi hệ thống" }, { status: 500 });
  }
}
