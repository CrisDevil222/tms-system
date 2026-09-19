import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkPermission } from "@/lib/checkPermission";

export async function GET(request: Request) {
  const hasPermission = await checkPermission("bao_cao_cong_no", "xem");
  if (!hasPermission) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const congNos = await prisma.congNo.findMany({
    include: { khachHang: true }
  });

  const map = new Map();
  congNos.forEach(cn => {
    if (!cn.khachHangId) return;
    if (!map.has(cn.khachHangId)) {
      map.set(cn.khachHangId, {
        khachHangId: cn.khachHangId,
        tenKhachHang: cn.khachHang?.tenKhachHang || "",
        tongPhaiThu: 0,
        tongPhaiTra: 0,
        daThanhToan: 0,
        conLai: 0
      });
    }
    const agg = map.get(cn.khachHangId);
    
    if (cn.loaiCongNo === 'phai_thu') {
      agg.tongPhaiThu += (cn.soTien || 0);
      agg.daThanhToan += (cn.soTienDaThanhToan || 0);
      agg.conLai += (cn.soTien || 0) - (cn.soTienDaThanhToan || 0);
    } else {
      agg.tongPhaiTra += (cn.soTien || 0);
      agg.daThanhToan -= (cn.soTienDaThanhToan || 0);
      agg.conLai -= ((cn.soTien || 0) - (cn.soTienDaThanhToan || 0));
    }
  });

  return NextResponse.json({ data: Array.from(map.values()) });
}
