import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { isUserAllowedAccessMonitor } from "@/lib/accessMonitor";
import { isUserAllowedOverview } from "@/lib/checkPermission";
import { isSessionTokenValid } from "@/lib/sessionTokens";

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) {
      return NextResponse.json({ data: [], canAccessMonitor: false, canAccessOverview: false });
    }

    const userId = parseInt(session.user.id as string, 10);
    if (isNaN(userId)) {
      return NextResponse.json({ data: [], canAccessMonitor: false, canAccessOverview: false });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { vaiTroRef: true }
    });

    if (!user || user.trangThai === "khoa") {
      return NextResponse.json({ data: [], canAccessMonitor: false, canAccessOverview: false });
    }

    const tokenSession = (session.user as { sessionToken?: string }).sessionToken;
    if (!isSessionTokenValid(user.activeSessionToken, tokenSession)) {
      return NextResponse.json({ data: [], canAccessMonitor: false, canAccessOverview: false });
    }

    const canAccessMonitor = isUserAllowedAccessMonitor(user);
    const canAccessOverview = isUserAllowedOverview(user);

    const vaiTro = user.vaiTroRef;
    const chucNangs = await prisma.chucNang.findMany({
      orderBy: [{ nhom: "asc" }, { thuTu: "asc" }],
    });

    if (vaiTro?.laHeThong) {
      // Admin hệ thống có toàn quyền cho tất cả ChucNang
      const allPerms = chucNangs.map((cn) => ({
        maChucNang: cn.maChucNang,
        xem: true,
        them: true,
        sua: true,
        xoa: true,
        inAn: true,
        xuatDuLieu: true,
        toanQuyen: true,
      }));
      return NextResponse.json({ data: allPerms, canAccessMonitor, canAccessOverview });
    }

    const [rolePerms, userPerms] = await Promise.all([
      vaiTro
        ? prisma.phanQuyen.findMany({ where: { vaiTroId: vaiTro.id } })
        : Promise.resolve([]),
      prisma.phanQuyenTaiKhoan.findMany({ where: { userId: user.id } }),
    ]);

    const rolePermMap = new Map(rolePerms.map((p) => [p.chucNangId, p]));
    const userPermMap = new Map(userPerms.map((p) => [p.chucNangId, p]));

    const perms = chucNangs.map((cn) => {
      const override = userPermMap.get(cn.id);
      const rolePerm = rolePermMap.get(cn.id);
      const legacyAdmin = !vaiTro && user.vaiTro === "admin";
      const source = override ?? rolePerm;

      if (!source && legacyAdmin) {
        return {
          maChucNang: cn.maChucNang,
          xem: true,
          them: true,
          sua: true,
          xoa: true,
          inAn: true,
          xuatDuLieu: true,
          toanQuyen: true,
        };
      }

      return {
        maChucNang: cn.maChucNang,
        xem: Boolean(source?.xem),
        them: Boolean(source?.them),
        sua: Boolean(source?.sua),
        xoa: Boolean(source?.xoa),
        inAn: Boolean(source?.inAn),
        xuatDuLieu: Boolean(source?.xuatDuLieu),
        toanQuyen: Boolean(source?.toanQuyen),
      };
    });

    return NextResponse.json({ data: perms, canAccessMonitor, canAccessOverview });
  } catch (error) {
    console.error("Error fetching permissions:", error);
    return NextResponse.json(
      { data: [], canAccessMonitor: false, canAccessOverview: false },
      { status: 500 }
    );
  }
}


