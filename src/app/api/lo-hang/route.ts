import { checkPermission } from "@/lib/checkPermission";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const hasPerm = await checkPermission("lo_hang", "xem");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền xem chức năng này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const searchParams = req.nextUrl.searchParams;
    const search = searchParams.get("search") || "";
    const trangThai = searchParams.get("trangThai");
    const trangThaiNot = searchParams.get("trangThaiNot");
    const maKhachHang = searchParams.get("maKhachHang");
    const ngayKeoVeStr = searchParams.get("ngayKeoVe");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = 150;
    const skip = (page - 1) * limit;
    
    // Build where clause
    let whereClause: any = { deletedAt: null };
    
    
    const ganXeFilter = searchParams.get("ganXeFilter");
    if (ganXeFilter === "chua_gan_xe") {
      whereClause.trangThai = "chua_gan_xe";
    } else if (ganXeFilter === "da_gan_xe") {
      whereClause.trangThai = { notIn: ["chua_gan_xe", "hoan_tat", "huy"] };
    }
    
    if (trangThai) whereClause.trangThai = trangThai;
  
    if (trangThaiNot) whereClause.trangThai = { not: trangThaiNot };
    if (maKhachHang) whereClause.maKhachHang = maKhachHang;
    
    if (ngayKeoVeStr) {
      // Parse YYYY-MM-DD directly as UTC 00:00:00
      const datesParts = ngayKeoVeStr.split('_');
      if (datesParts.length === 2) {
        const startDate = new Date(datesParts[0]);
        const endDate = new Date(datesParts[1]);
        endDate.setDate(endDate.getDate() + 1);
        whereClause.ngayKeoVe = {
          gte: startDate,
          lt: endDate
        };
      } else {
        const startOfDay = new Date(ngayKeoVeStr);
        const nextDay = new Date(startOfDay);
        nextDay.setDate(nextDay.getDate() + 1);
        whereClause.ngayKeoVe = {
          gte: startOfDay,
          lt: nextDay
        };
      }
    }
    
    if (search) {
      whereClause = {
        ...whereClause,
        OR: [
          { maLo: { contains: search } },
          { tenHangHoa: { contains: search } },
          { maKhachHang: { contains: search } },
          { maChuyenGhep: { contains: search } }
        ]
      }
    }

    // Hidden ordering rule:
    // 0: Nhap (not Le) -> 1: Xuat (not Le) -> 2: Nhap L (Nhap + Le) -> 3: Xuat L (Xuat + Le) -> 4: Everything else
    // Within each tier: cluster identical/similar tenKhachHang together, with the newest added on top.
    const getOrderTier = (loaiHang: string | null, loaiHangHoa: string | null): number => {
      const lh = (loaiHang || "").trim().toLowerCase();
      const lhh = (loaiHangHoa || "").trim().toLowerCase();

      if (lh === "nhap l" || (lh === "nhap" && lhh === "le")) return 2;
      if (lh === "xuat l" || (lh === "xuat" && lhh === "le")) return 3;
      if (lh === "nhap") return 0;
      if (lh === "xuat") return 1;
      return 4;
    };

    const allMeta = await prisma.loHang.findMany({
      where: whereClause,
      select: {
        id: true,
        loaiHang: true,
        loaiHangHoa: true,
        tenKhachHang: true,
        createdAt: true,
      },
    });

    const totalCount = allMeta.length;

    const tiers: typeof allMeta[] = [[], [], [], [], []];
    for (const row of allMeta) {
      tiers[getOrderTier(row.loaiHang, row.loaiHangHoa)].push(row);
    }

    const compareNewestFirst = (a: { createdAt: Date; id: number }, b: { createdAt: Date; id: number }) => {
      const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
      return timeDiff !== 0 ? timeDiff : b.id - a.id;
    };

    const orderedIds: number[] = [];
    for (const tierRows of tiers) {
      if (tierRows.length === 0) continue;

      const customerGroups = new Map<string, typeof tierRows>();
      for (const row of tierRows) {
        const key = (row.tenKhachHang || "").trim().replace(/\s+/g, " ").toLowerCase() || `__empty_${row.id}`;
        const group = customerGroups.get(key);
        if (group) {
          group.push(row);
        } else {
          customerGroups.set(key, [row]);
        }
      }

      const sortedGroups = Array.from(customerGroups.values()).map((group) => {
        group.sort(compareNewestFirst);
        return group;
      });

      sortedGroups.sort((a, b) => compareNewestFirst(a[0], b[0]));

      for (const group of sortedGroups) {
        for (const row of group) {
          orderedIds.push(row.id);
        }
      }
    }

    const pageIds = orderedIds.slice(Math.max(0, skip), Math.max(0, skip) + limit);

    let loHangs: any[] = [];
    if (pageIds.length > 0) {
      const fetched = await prisma.loHang.findMany({
        where: { id: { in: pageIds } },
        include: { hangTau: true, cangNang: true, cangHa: true },
      });
      const byId = new Map(fetched.map((item) => [item.id, item]));
      loHangs = pageIds.map((id) => byId.get(id)).filter(Boolean);
    }

    return NextResponse.json({ data: loHangs, totalCount, page, limit });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lấy danh sách lô hàng" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const hasPerm = await checkPermission("lo_hang", "them");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const body = await req.json();
    
    const newLoHang = await prisma.$transaction(async (tx) => {
      const today = new Date();
      const yy = today.getFullYear().toString().slice(-2);
      const mm = (today.getMonth() + 1).toString().padStart(2, '0');
      const dd = today.getDate().toString().padStart(2, '0');
      const prefix = `HL${yy}${mm}${dd}`; // HL261011
      
      const count = await tx.loHang.count({
        where: {
          maLo: {
            startsWith: prefix
          }
        }
      });
      const stt = (count + 1).toString().padStart(3, '0');
      const maLo = `${prefix}${stt}`;

      return await tx.loHang.create({
        data: {
          maLo: maLo,
          saleId: body.saleId,
          saleName: body.saleName,
          maKhachHang: body.maKhachHang,
          tenKhachHang: body.tenKhachHang,
          ngayDongTraHang: body.ngayDongTraHang ? new Date(body.ngayDongTraHang) : null,
          ngayKeoVe: body.ngayKeoVe ? new Date(body.ngayKeoVe) : null,
          gioHenLay: body.gioHenLay,
          maChuyenGhep: body.maChuyenGhep,
          trangThai: body.trangThai || "chua_gan_xe",
          tenHangHoa: body.tenHangHoa,
          soBookBill: body.soBookBill,
          soToKhai: body.soToKhai,
          soChi: body.soChi,
          daiLy: body.daiLy,
          loaiCont: body.loaiCont,
          loaiHangHoa: body.loaiHangHoa,
          loaiHang: body.loaiHang,
          isHangChiDinh: body.isHangChiDinh || false,
          soLuongCont20: body.soLuongCont20 ? parseInt(body.soLuongCont20) : 0,
          soLuongCont40: body.soLuongCont40 ? parseInt(body.soLuongCont40) : 0,
          soLuongCont45: body.soLuongCont45 ? parseInt(body.soLuongCont45) : 0,
          baiNang: body.baiNang,
          hangTauId: body.hangTauId ? parseInt(body.hangTauId) : null,
          cangNangId: body.cangNangId ? parseInt(body.cangNangId) : null,
          cangHaId: body.cangHaId ? parseInt(body.cangHaId) : null,
          diemDongTraHang: body.diemDongTraHang,
          ghiChu: body.ghiChu,
          
          // New fields
          soCong: body.soCong ? parseFloat(body.soCong) : null,
          loaiXeYeuCau: body.loaiXeYeuCau || null,
          cangNangText: body.cangNangText || null,
          cangHaText: body.cangHaText || null,
          sdtLaiXeNhanh: body.sdtLaiXeNhanh || null
        }
      });
    });

    return NextResponse.json({ data: newLoHang, message: "Tạo lô hàng thành công" });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Lỗi tạo lô hàng" }, { status: 500 });
  }
}
