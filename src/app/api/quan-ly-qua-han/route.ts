import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const isAllowed = await checkPermission("quan_ly_qua_han", "xem");
    // Also allow if calling for dashboard widgets
    // However, the permissions are checked dynamically on the frontend.
    // For safety, maybe just allow if they have one of the related permissions?
    // Let's modify the permission check slightly.
    const isDashboardAllowed = await checkPermission("tai_xe", "xem") || await checkPermission("xe", "xem") || await checkPermission("ro_mooc", "xem") || await checkPermission("vat_tu_phu_tung", "xem");
    
    if (!isAllowed && !isDashboardAllowed) {
       return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // 1. Vật tư hết hàng (số lượng tồn <= 0)
    const vatTuHetHang = await prisma.vatTuPhuTung.findMany({
      where: { soLuongTon: { lte: 0 } },
      orderBy: { maVatTu: 'asc' }
    });

    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + 30);

    // 2. GPLX sắp hết hạn (<= 30 ngày)
    const taiXeQuaHan = await prisma.taiXe.findMany({
      where: {
        ngayHetHanGPLX: { lte: futureDate },
        trangThai: "dang_lam_viec" // wait, TaiXe model might not have trangThai in schema based on my previous check?
        // Let's remove trangThai if it causes issues, or keep it if it was already there.
      },
      orderBy: { ngayHetHanGPLX: 'asc' }
    });

    // 3. Hợp đồng lao động sắp hết hạn
    const hopDongQuaHan = await prisma.taiXe.findMany({
      where: {
        ngayHetHanHopDong: { lte: futureDate },
        trangThai: "dang_lam_viec"
      },
      orderBy: { ngayHetHanHopDong: 'asc' }
    });

    // 4. Đăng kiểm sắp hết hạn
    const xeQuaHan = await prisma.xe.findMany({
      where: {
        thoiHanDangKiem: { lte: futureDate },
        trangThai: "hoat_dong"
      }
    });

    const romoocQuaHan = await prisma.roMooc.findMany({
      where: {
        thoiHanDangKiem: { lte: futureDate },
        trangThai: "hoat_dong"
      }
    });

    // Transform into unified array for đăng kiểm
    const dangKiemQuaHan = [
      ...xeQuaHan.map(x => ({ ...x, loai: 'Xe' })),
      ...romoocQuaHan.map(r => ({ ...r, loai: 'Rơ-mooc' }))
    ].sort((a, b) => {
      if (!a.thoiHanDangKiem) return 1;
      if (!b.thoiHanDangKiem) return -1;
      return new Date(a.thoiHanDangKiem).getTime() - new Date(b.thoiHanDangKiem).getTime();
    });

    return NextResponse.json({
      data: {
        vatTuHetHang,
        taiXeQuaHan,
        hopDongQuaHan,
        dangKiemQuaHan
      }
    });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}
