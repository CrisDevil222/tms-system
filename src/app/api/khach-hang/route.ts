import { checkPermission } from "@/lib/checkPermission";
import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const hasPerm = (await checkPermission("khach_hang", "xem")) || (await checkPermission("lo_hang", "xem")) || (await checkPermission("dieu_xe", "xem"));
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền xem chức năng này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    
    let where = {};
    if (search) {
      where = {
        OR: [
          { maKhachHang: { contains: search, mode: "insensitive" } },
          { tenKhachHang: { contains: search, mode: "insensitive" } },
          { tenXuatHoaDon: { contains: search, mode: "insensitive" } },
          { maSoThue: { contains: search, mode: "insensitive" } },
          { sdt: { contains: search, mode: "insensitive" } }
        ]
      };
    }
    
    const data = await prisma.khachHang.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    const recentRoutes = await prisma.loHang.findMany({
      where: {
        deletedAt: null,
        diemDongTraHang: { not: null },
        NOT: { diemDongTraHang: "" },
      },
      select: { maKhachHang: true, tenKhachHang: true, diemDongTraHang: true },
      orderBy: { id: "desc" },
    });

    const routeByMaKh = new Map<string, string>();
    const routeByTenKh = new Map<string, string>();
    for (const r of recentRoutes) {
      const route = (r.diemDongTraHang || "").trim();
      if (!route || route === "-") continue;
      if (r.maKhachHang && !routeByMaKh.has(r.maKhachHang)) {
        routeByMaKh.set(r.maKhachHang, route);
      }
      const tenKey = (r.tenKhachHang || "").trim().toUpperCase();
      if (tenKey && !routeByTenKh.has(tenKey)) {
        routeByTenKh.set(tenKey, route);
      }
    }

    const enrichedData = data.map((k) => {
      const tenKey = (k.tenKhachHang || "").trim().toUpperCase();
      const defaultTuyenDuong =
        (k.diaChiGiaoHangChinh || "").trim() ||
        (k.diaChi || "").trim() ||
        routeByMaKh.get(k.maKhachHang) ||
        (tenKey ? routeByTenKh.get(tenKey) : "") ||
        "";
      return { ...k, defaultTuyenDuong };
    }).sort((a, b) =>
      (a.tenKhachHang || "").trim().localeCompare((b.tenKhachHang || "").trim(), "vi", { sensitivity: "base" })
    );

    return NextResponse.json({ data: enrichedData });
  } catch (error) {
    return NextResponse.json({ error: 'Lỗi kết nối CSDL' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const hasPerm = await checkPermission("khach_hang", "them");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const body = await req.json();
    if (body.maKhachHang) { body.maKhachHang = body.maKhachHang.toUpperCase(); }
    if (body.tenKhachHang) { body.tenKhachHang = String(body.tenKhachHang).toUpperCase(); }
    const existing = await prisma.khachHang.findUnique({
      where: { maKhachHang: body.maKhachHang }
    });
    if (existing) {
      return NextResponse.json({ error: 'Mã khách hàng đã tồn tại' }, { status: 400 });
    }
    const data = await prisma.khachHang.create({
      data: body
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: 'Lỗi tạo bản ghi' }, { status: 500 });
  }
}

