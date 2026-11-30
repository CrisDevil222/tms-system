import { checkPermission, isCurrentUserAdmin } from "@/lib/checkPermission";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const hasPerm = await checkPermission("lo_hang", "xem");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền xem chức năng này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const isAdmin = await isCurrentUserAdmin();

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

    // Non-admin limit: chỉ được xem các lô hàng trong hôm qua, hôm nay, ngày mai và ngày kia (theo giờ VN UTC+7)
    let dateLimitWindow: { min: string; max: string } | null = null;
    if (!isAdmin) {
      const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
      const vnYear = vnNow.getUTCFullYear();
      const vnMonth = vnNow.getUTCMonth();
      const vnDay = vnNow.getUTCDate();

      const minDate = new Date(Date.UTC(vnYear, vnMonth, vnDay - 1));
      const maxDateInclusive = new Date(Date.UTC(vnYear, vnMonth, vnDay + 2));
      const maxDateExclusive = new Date(Date.UTC(vnYear, vnMonth, vnDay + 3));

      dateLimitWindow = {
        min: minDate.toISOString().slice(0, 10),
        max: maxDateInclusive.toISOString().slice(0, 10),
      };

      const existingGte: Date | undefined = whereClause.ngayKeoVe?.gte;
      const existingLt: Date | undefined = whereClause.ngayKeoVe?.lt;

      const clampedGte = existingGte && existingGte > minDate ? existingGte : minDate;
      const clampedLt = existingLt && existingLt < maxDateExclusive ? existingLt : maxDateExclusive;

      whereClause.ngayKeoVe = {
        gte: clampedGte,
        lt: clampedLt,
      };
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
    // 1. Tier: 0 (Nhập) -> 1 (Xuất) -> 2 (Khác)
    // 2. Date (ngayKeoVe desc, null last) & Hour (gioHenLay asc 00h->23h, empty last)
    // 3. Within each (tier, date, hour): cluster identical/similar tenKhachHang together, newest added on top.
    const getOrderTier = (loaiHang: string | null): number => {
      const lh = (loaiHang || "").trim().toLowerCase();

      if (lh === "nhap" || lh === "nhap l") return 0;
      if (lh === "xuat" || lh === "xuat l") return 1;
      return 2;
    };

    const getDateKey = (d: Date | null): string => {
      if (!d) return "";
      return d.toISOString().slice(0, 10);
    };

    const parseHourMinutes = (gio: string | null): number => {
      if (!gio) return Number.POSITIVE_INFINITY;
      const m = gio.trim().match(/^(\d{1,2})(?:[:hH](\d{1,2}))?/);
      if (!m) return Number.POSITIVE_INFINITY;
      const hh = parseInt(m[1], 10);
      const mm = m[2] ? parseInt(m[2], 10) : 0;
      if (Number.isNaN(hh) || hh < 0 || hh > 23) return Number.POSITIVE_INFINITY;
      return hh * 60 + (Number.isNaN(mm) ? 0 : mm);
    };

    const allMeta = await prisma.loHang.findMany({
      where: whereClause,
      select: {
        id: true,
        loaiHang: true,
        ngayKeoVe: true,
        gioHenLay: true,
        tenKhachHang: true,
        createdAt: true,
      },
    });

    const totalCount = allMeta.length;

    const tiers: typeof allMeta[] = [[], [], []];
    for (const row of allMeta) {
      tiers[getOrderTier(row.loaiHang)].push(row);
    }

    const compareNewestFirst = (a: { createdAt: Date; id: number }, b: { createdAt: Date; id: number }) => {
      const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
      return timeDiff !== 0 ? timeDiff : b.id - a.id;
    };

    const orderedIds: number[] = [];
    for (const tierRows of tiers) {
      if (tierRows.length === 0) continue;

      // Branch: group by (date, hour) first
      const dateHourBuckets = new Map<
        string,
        { dateKey: string; hourMinutes: number; rows: typeof tierRows }
      >();

      for (const row of tierRows) {
        const dateKey = getDateKey(row.ngayKeoVe);
        const hourMinutes = parseHourMinutes(row.gioHenLay);
        const bucketKey = `${dateKey}|${hourMinutes}`;
        const bucket = dateHourBuckets.get(bucketKey);
        if (bucket) {
          bucket.rows.push(row);
        } else {
          dateHourBuckets.set(bucketKey, { dateKey, hourMinutes, rows: [row] });
        }
      }

      // Sort (date, hour) buckets: newest date first (empty last), then earliest hour 00h->23h (empty last)
      const sortedDateHourBuckets = Array.from(dateHourBuckets.values()).sort((a, b) => {
        if (a.dateKey !== b.dateKey) {
          if (!a.dateKey) return 1;
          if (!b.dateKey) return -1;
          return b.dateKey.localeCompare(a.dateKey);
        }
        return a.hourMinutes - b.hourMinutes;
      });

      // Within each (date, hour) bucket: cluster similar tenKhachHang together, newest added on top
      for (const bucket of sortedDateHourBuckets) {
        const customerGroups = new Map<string, typeof tierRows>();
        for (const row of bucket.rows) {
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
    }

    const pageIds = orderedIds.slice(Math.max(0, skip), Math.max(0, skip) + limit);

    let loHangs: any[] = [];
    if (pageIds.length > 0) {
      const fetched = await prisma.loHang.findMany({
        where: { id: { in: pageIds } },
        include: { hangTau: true, cangNang: true, cangHa: true },
      });

      const xeIds = Array.from(
        new Set(fetched.map((item) => item.xeId).filter((id): id is number => id != null))
      );
      const xeMap = new Map<number, { id: number; bienSoXe: string }>();
      if (xeIds.length > 0) {
        const xes = await prisma.xe.findMany({
          where: { id: { in: xeIds } },
          select: { id: true, bienSoXe: true },
        });
        for (const x of xes) xeMap.set(x.id, x);
      }

      const byId = new Map(
        fetched.map((item) => [
          item.id,
          { ...item, xe: item.xeId ? xeMap.get(item.xeId) || null : null },
        ])
      );
      loHangs = pageIds.map((id) => byId.get(id)).filter(Boolean);
    }

    return NextResponse.json({
      data: loHangs,
      totalCount,
      page,
      limit,
      isDateLimited: !isAdmin,
      dateLimitWindow,
    });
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
