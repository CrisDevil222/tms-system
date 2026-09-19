import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ data: [] });
    }

    const userId = parseInt(session.user.id as string);
    if (isNaN(userId)) {
      return NextResponse.json({ data: [] });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { vaiTroRef: true }
    });

    if (!user || !user.vaiTroRef) {
      return NextResponse.json({ data: [] });
    }

    const vaiTro = user.vaiTroRef;

    if (vaiTro.laHeThong) {
      // Admin gets full permissions for all ChucNang
      const chucNangs = await prisma.chucNang.findMany();
      const allPerms = chucNangs.map(cn => ({
        maChucNang: cn.maChucNang,
        xem: true,
        them: true,
        sua: true,
        xoa: true,
        inAn: true,
        xuatDuLieu: true,
        toanQuyen: true
      }));
      return NextResponse.json({ data: allPerms });
    }

    // Normal user: fetch PhanQuyen mapped to ChucNang
    const phanQuyens = await prisma.phanQuyen.findMany({
      where: { vaiTroId: vaiTro.id },
      include: { chucNang: true }
    });

    const perms = phanQuyens.map(pq => ({
      maChucNang: pq.chucNang.maChucNang,
      xem: pq.xem,
      them: pq.them,
      sua: pq.sua,
      xoa: pq.xoa,
      inAn: pq.inAn,
      xuatDuLieu: pq.xuatDuLieu,
      toanQuyen: pq.toanQuyen
    }));

    return NextResponse.json({ data: perms });
  } catch (error) {
    console.error("Error fetching permissions:", error);
    return NextResponse.json({ data: [] }, { status: 500 });
  }
}


