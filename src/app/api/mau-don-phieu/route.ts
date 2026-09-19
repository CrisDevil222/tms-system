import { checkPermission } from "@/lib/checkPermission";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const hasPerm = await checkPermission("mau_don_phieu", "xem");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const templates = await prisma.mauDonPhieu.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: "desc" }
    });
    return NextResponse.json({ data: templates });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lấy danh sách mẫu đơn" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const hasPerm = await checkPermission("mau_don_phieu", "them");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const body = await req.json();
    
    const newTemplate = await prisma.mauDonPhieu.create({
      data: {
        tenMau: body.tenMau,
        loaiMau: body.loaiMau,
        trangThaiKichHoat: body.trangThaiKichHoat ?? true,
        currentVersion: 1,
        versions: {
          create: {
            version: 1,
            noiDungTemplate: body.noiDungTemplate,
            danhSachBienDongDuoc: body.danhSachBienDongDuoc
          }
        }
      },
      include: { versions: true }
    });

    return NextResponse.json({ data: newTemplate, message: "Tạo mẫu đơn thành công" });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi tạo mẫu đơn" }, { status: 500 });
  }
}

