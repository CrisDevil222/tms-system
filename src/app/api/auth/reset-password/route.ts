import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { encryptExportPassword } from "@/lib/passwordCrypto";

export async function POST(req: NextRequest) {
  try {
    const { token, newPassword } = await req.json();
    if (!token || !newPassword || newPassword.length < 8) {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ (mật khẩu tối thiểu 8 ký tự)" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { resetToken: token } });
    
    if (!user || !user.resetTokenExpiry || user.resetTokenExpiry < new Date()) {
      return NextResponse.json({ error: "Link khôi phục không hợp lệ hoặc đã hết hạn" }, { status: 400 });
    }

    const matKhauHash = await bcrypt.hash(newPassword, 10);
    const matKhauEnc = encryptExportPassword(newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        matKhauHash,
        matKhauEnc,
        resetToken: null,
        resetTokenExpiry: null,
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi hệ thống" }, { status: 500 });
  }
}

