import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { isCurrentUserAdmin } from "@/lib/checkPermission";

export async function GET(req: NextRequest) {
  try {
    if (!(await isCurrentUserAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const vaiTroId = searchParams.get('vaiTroId');
    if (!vaiTroId) return NextResponse.json({ error: "Thiếu vaiTroId" }, { status: 400 });

    const vaiTroIdNum = parseInt(vaiTroId, 10);
    if (Number.isNaN(vaiTroIdNum)) {
      return NextResponse.json({ error: "vaiTroId không hợp lệ" }, { status: 400 });
    }

    const phanQuyens = await prisma.phanQuyen.findMany({
      where: { vaiTroId: vaiTroIdNum }
    });
    return NextResponse.json(phanQuyens);
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lấy dữ liệu phân quyền" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!(await isCurrentUserAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const updates = await req.json(); // [{ vaiTroId, chucNangId, xem, them, sua, xoa, inAn, xuatDuLieu, toanQuyen }]
    if (!Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
    }

    // Verify if it's admin role (laHeThong)
    const vaiTroId = Number(updates[0].vaiTroId);
    const role = await prisma.vaiTro.findUnique({ where: { id: vaiTroId } });
    if (!role) {
      return NextResponse.json({ error: "Vai trò không tồn tại" }, { status: 404 });
    }
    if (role.laHeThong) {
      return NextResponse.json({ error: "Không được sửa quyền của vai trò hệ thống" }, { status: 400 });
    }

    await prisma.$transaction(
      updates.map(u => 
        prisma.phanQuyen.upsert({
          where: { vaiTroId_chucNangId: { vaiTroId: u.vaiTroId, chucNangId: u.chucNangId } },
          create: {
            vaiTroId: u.vaiTroId,
            chucNangId: u.chucNangId,
            xem: Boolean(u.xem),
            them: Boolean(u.them),
            sua: Boolean(u.sua),
            xoa: Boolean(u.xoa),
            inAn: Boolean(u.inAn),
            xuatDuLieu: Boolean(u.xuatDuLieu),
            toanQuyen: Boolean(u.toanQuyen),
          },
          update: {
            xem: Boolean(u.xem),
            them: Boolean(u.them),
            sua: Boolean(u.sua),
            xoa: Boolean(u.xoa),
            inAn: Boolean(u.inAn),
            xuatDuLieu: Boolean(u.xuatDuLieu),
            toanQuyen: Boolean(u.toanQuyen),
          }
        })
      )
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Lỗi cập nhật phân quyền" }, { status: 500 });
  }
}

