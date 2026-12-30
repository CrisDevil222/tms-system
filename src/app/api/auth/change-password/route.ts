import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import bcrypt from "bcryptjs";
import { encryptExportPassword } from "@/lib/passwordCrypto";

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { currentPassword, newPassword } = await req.json();
    if (!currentPassword || !newPassword || newPassword.length < 8) {
      return NextResponse.json({ error: "Mật khẩu mới phải từ 8 ký tự trở lên" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { id: parseInt(session.user.id as string) } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    const isMatch = await bcrypt.compare(currentPassword, user.matKhauHash);
    if (!isMatch) return NextResponse.json({ error: "Mật khẩu hiện tại không đúng" }, { status: 400 });

    const matKhauHash = await bcrypt.hash(newPassword, 10);
    const matKhauEnc = encryptExportPassword(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { matKhauHash, matKhauEnc }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi đổi mật khẩu" }, { status: 500 });
  }
}

