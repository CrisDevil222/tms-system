import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkPermission } from "@/lib/checkPermission";

export async function GET(request: Request) {
  const hasPermission = await checkPermission("bao_cao_doanh_thu", "xem");
  if (!hasPermission) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const year = searchParams.get("year") || new Date().getFullYear().toString();
  const yearNum = parseInt(year);

  const months = Array.from({ length: 12 }, (_, i) => ({
    thang: i + 1,
    tongDoanhThu: 0,
    tongChiPhiDau: 0,
    tongChiPhiSuaChua: 0,
    tongChiPhiLuong: 0,
    loiNhuan: 0
  }));

  const loHangs = await prisma.loHang.findMany({
    where: { ngayKeoVe: { gte: new Date(yearNum, 0, 1), lt: new Date(yearNum + 1, 0, 1) } }
  });

  const dauCapXes = await prisma.dauCapXe.findMany({
    where: { ngayCap: { gte: new Date(yearNum, 0, 1), lt: new Date(yearNum + 1, 0, 1) } }
  });

  const suaChuas = await prisma.thaySuaChua.findMany({
    where: { ngaySua: { gte: new Date(yearNum, 0, 1), lt: new Date(yearNum + 1, 0, 1) } }
  });

  const luongLaiXes = await prisma.luongLaiXe.findMany({
    where: { thangLuong: { endsWith: `-${yearNum}` } }
  });

  loHangs.forEach(item => {
    if (item.ngayKeoVe && item.giaCuocVanChuyen) {
      const m = new Date(item.ngayKeoVe).getMonth();
      months[m].tongDoanhThu += item.giaCuocVanChuyen;
    }
  });

  dauCapXes.forEach(item => {
    if (item.ngayCap && item.thanhTien) {
      const m = new Date(item.ngayCap).getMonth();
      months[m].tongChiPhiDau += item.thanhTien;
    }
  });

  suaChuas.forEach(item => {
    if (item.ngaySua && item.thanhTien) {
      const m = new Date(item.ngaySua).getMonth();
      months[m].tongChiPhiSuaChua += item.thanhTien;
    }
  });

  luongLaiXes.forEach(item => {
    if (item.thangLuong && item.thucLinh) {
      const parts = item.thangLuong.split('-');
      if (parts.length === 2) {
        const m = parseInt(parts[0]) - 1;
        if (m >= 0 && m < 12) {
          months[m].tongChiPhiLuong += item.thucLinh;
        }
      }
    }
  });

  months.forEach(m => {
    m.loiNhuan = m.tongDoanhThu - (m.tongChiPhiDau + m.tongChiPhiSuaChua + m.tongChiPhiLuong);
  });

  return NextResponse.json({ data: months });
}
