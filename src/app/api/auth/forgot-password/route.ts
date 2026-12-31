import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json();
    if (!email || typeof email !== "string") {
      return NextResponse.json({ error: "Thiếu email" }, { status: 400 });
    }

    // Check email existence silently without leaking token or account status.
    // Password reset tokens must only be delivered via a verified email channel (SMTP),
    // never returned in the HTTP response.
    await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
      select: { id: true },
    });

    return NextResponse.json({
      success: true,
      message:
        "Yêu cầu đã được ghi nhận. Hiện hệ thống chưa bật gửi email tự động — vui lòng liên hệ Quản trị viên để đặt lại mật khẩu.",
    });
  } catch (error) {
    console.error("Forgot password API error:", error);
    return NextResponse.json({ error: "Lỗi hệ thống" }, { status: 500 });
  }
}

