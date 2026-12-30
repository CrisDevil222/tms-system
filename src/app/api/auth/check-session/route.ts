import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ valid: false, reason: "unauthenticated" });
    }

    const userId = parseInt(session.user.id as string, 10);
    if (Number.isNaN(userId)) {
      return NextResponse.json({ valid: false, reason: "unauthenticated" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { activeSessionToken: true, trangThai: true, email: true, hoTen: true },
    });

    if (!user || user.trangThai === "khoa") {
      return NextResponse.json({ valid: false, reason: "locked" });
    }

    const tokenSession = (session.user as any).sessionToken;
    if (user.activeSessionToken && tokenSession !== user.activeSessionToken) {
      return NextResponse.json({ valid: false, reason: "other_device" });
    }

    return NextResponse.json({ valid: true, email: user.email, hoTen: user.hoTen });
  } catch {
    return NextResponse.json({ valid: true });
  }
}
