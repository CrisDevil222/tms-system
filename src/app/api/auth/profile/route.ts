import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { isSessionTokenValid } from "@/lib/sessionTokens";
import { isPrivilegedPersonName, isUserAllowedOverview } from "@/lib/checkPermission";

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = parseInt(session.user.id as string, 10);
    if (Number.isNaN(userId)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { vaiTroRef: true },
    });

    if (!currentUser || currentUser.trangThai === "khoa") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const tokenSession = (session.user as { sessionToken?: string }).sessionToken;
    if (!isSessionTokenValid(currentUser.activeSessionToken, tokenSession)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { hoTen } = await req.json();
    const nextHoTen = String(hoTen ?? "").trim();
    if (!nextHoTen) {
      return NextResponse.json({ error: "Thiếu thông tin họ tên" }, { status: 400 });
    }

    if (!isUserAllowedOverview(currentUser) && isPrivilegedPersonName(nextHoTen)) {
      return NextResponse.json(
        { error: "Không thể đặt trùng họ tên với tài khoản quản trị được bảo vệ." },
        { status: 403 }
      );
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: { hoTen: nextHoTen },
      select: {
        id: true,
        email: true,
        hoTen: true,
        vaiTro: true,
        vaiTroId: true,
        trangThai: true,
      },
    });

    return NextResponse.json(user);
  } catch (error) {
    console.error("Lỗi cập nhật profile:", error);
    return NextResponse.json({ error: "Lỗi cập nhật profile" }, { status: 500 });
  }
}

