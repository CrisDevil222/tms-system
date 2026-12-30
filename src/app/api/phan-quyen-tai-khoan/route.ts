import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { isCurrentUserAdmin } from "@/lib/checkPermission";

export async function GET(req: NextRequest) {
  try {
    if (!(await isCurrentUserAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const userIdParam = searchParams.get("userId");
    if (!userIdParam) {
      return NextResponse.json({ error: "Thiếu userId" }, { status: 400 });
    }

    const userId = parseInt(userIdParam, 10);
    if (Number.isNaN(userId)) {
      return NextResponse.json({ error: "userId không hợp lệ" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        hoTen: true,
        vaiTro: true,
        vaiTroId: true,
        trangThai: true,
        vaiTroRef: {
          select: {
            id: true,
            tenVaiTro: true,
            laHeThong: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Không tìm thấy tài khoản" }, { status: 404 });
    }

    const [chucNangs, rolePerms, userPerms] = await Promise.all([
      prisma.chucNang.findMany({
        orderBy: [{ nhom: "asc" }, { thuTu: "asc" }],
      }),
      user.vaiTroId
        ? prisma.phanQuyen.findMany({ where: { vaiTroId: user.vaiTroId } })
        : Promise.resolve([]),
      prisma.phanQuyenTaiKhoan.findMany({ where: { userId: user.id } }),
    ]);

    const rolePermMap = new Map(rolePerms.map((p) => [p.chucNangId, p]));
    const userPermMap = new Map(userPerms.map((p) => [p.chucNangId, p]));
    const isSystem = Boolean(user.vaiTroRef?.laHeThong);

    const permissions = chucNangs.map((cn) => {
      const override = userPermMap.get(cn.id);
      const rolePerm = rolePermMap.get(cn.id);

      const roleDefaults = {
        xem: Boolean(rolePerm?.xem),
        them: Boolean(rolePerm?.them),
        sua: Boolean(rolePerm?.sua),
        xoa: Boolean(rolePerm?.xoa),
        inAn: Boolean(rolePerm?.inAn),
        xuatDuLieu: Boolean(rolePerm?.xuatDuLieu),
        toanQuyen: Boolean(rolePerm?.toanQuyen),
      };

      if (isSystem) {
        return {
          userId: user.id,
          chucNangId: cn.id,
          xem: true,
          them: true,
          sua: true,
          xoa: true,
          inAn: true,
          xuatDuLieu: true,
          toanQuyen: true,
          isCustom: false,
          roleDefaults: {
            xem: true,
            them: true,
            sua: true,
            xoa: true,
            inAn: true,
            xuatDuLieu: true,
            toanQuyen: true,
          },
        };
      }

      const active = override ?? roleDefaults;

      return {
        userId: user.id,
        chucNangId: cn.id,
        xem: Boolean(active.xem),
        them: Boolean(active.them),
        sua: Boolean(active.sua),
        xoa: Boolean(active.xoa),
        inAn: Boolean(active.inAn),
        xuatDuLieu: Boolean(active.xuatDuLieu),
        toanQuyen: Boolean(active.toanQuyen),
        isCustom: Boolean(override),
        roleDefaults,
      };
    });

    return NextResponse.json({
      user,
      permissions,
      customCount: userPerms.length,
    });
  } catch (error) {
    console.error("GET /api/phan-quyen-tai-khoan error:", error);
    return NextResponse.json({ error: "Lỗi lấy dữ liệu phân quyền tài khoản" }, { status: 500 });
  }
}

interface UpdatePermissionItem {
  chucNangId: number;
  mode: "custom" | "reset_to_role";
  xem?: boolean;
  them?: boolean;
  sua?: boolean;
  xoa?: boolean;
  inAn?: boolean;
  xuatDuLieu?: boolean;
  toanQuyen?: boolean;
}

export async function PATCH(req: NextRequest) {
  try {
    if (!(await isCurrentUserAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const userId = Number(body?.userId);
    const updates = body?.updates as UpdatePermissionItem[] | undefined;

    if (!userId || Number.isNaN(userId) || !Array.isArray(updates) || updates.length === 0) {
      return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { vaiTroRef: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Không tìm thấy tài khoản" }, { status: 404 });
    }

    if (targetUser.vaiTroRef?.laHeThong) {
      return NextResponse.json(
        { error: "Không được sửa quyền của tài khoản Quản trị viên hệ thống" },
        { status: 400 }
      );
    }

    const ops = updates.map((u) => {
      const chucNangId = Number(u.chucNangId);
      if (u.mode === "reset_to_role") {
        return prisma.phanQuyenTaiKhoan.deleteMany({
          where: { userId, chucNangId },
        });
      }
      return prisma.phanQuyenTaiKhoan.upsert({
        where: { userId_chucNangId: { userId, chucNangId } },
        create: {
          userId,
          chucNangId,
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
        },
      });
    });

    await prisma.$transaction(ops);

    const customCount = await prisma.phanQuyenTaiKhoan.count({
      where: { userId },
    });

    return NextResponse.json({ success: true, customCount });
  } catch (error) {
    console.error("PATCH /api/phan-quyen-tai-khoan error:", error);
    return NextResponse.json({ error: "Lỗi cập nhật phân quyền tài khoản" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!(await isCurrentUserAdmin())) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const userIdParam = searchParams.get("userId");
    if (!userIdParam) {
      return NextResponse.json({ error: "Thiếu userId" }, { status: 400 });
    }

    const userId = parseInt(userIdParam, 10);
    if (Number.isNaN(userId)) {
      return NextResponse.json({ error: "userId không hợp lệ" }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: userId },
      include: { vaiTroRef: true },
    });

    if (!targetUser) {
      return NextResponse.json({ error: "Không tìm thấy tài khoản" }, { status: 404 });
    }

    if (targetUser.vaiTroRef?.laHeThong) {
      return NextResponse.json(
        { error: "Không thể thay đổi quyền của tài khoản Quản trị viên hệ thống" },
        { status: 400 }
      );
    }

    await prisma.phanQuyenTaiKhoan.deleteMany({
      where: { userId },
    });

    return NextResponse.json({ success: true, customCount: 0 });
  } catch (error) {
    console.error("DELETE /api/phan-quyen-tai-khoan error:", error);
    return NextResponse.json({ error: "Lỗi khôi phục quyền tài khoản" }, { status: 500 });
  }
}
