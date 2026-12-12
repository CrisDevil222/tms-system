import { checkPermission, isCurrentUserAdmin } from "@/lib/checkPermission";
import { auth } from "@/auth";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const hasPerm = (await checkPermission("lo_hang", "xem")) || (await checkPermission("dieu_xe", "xem"));
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền xem chức năng này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const isAdmin = await isCurrentUserAdmin();

    const searchParams = req.nextUrl.searchParams;
    const search = searchParams.get("search") || "";
    const trangThai = searchParams.get("trangThai");
    const trangThaiNot = searchParams.get("trangThaiNot");
    const maKhachHang = searchParams.get("maKhachHang");
    const ngayKeoVeStr = searchParams.get("ngayKeoVe");
    const soToKhai = searchParams.get("soToKhai")?.trim() || "";
    const soBookBill = searchParams.get("soBookBill")?.trim() || "";
    const soChi = searchParams.get("soChi")?.trim() || "";
    const saleFilter = searchParams.get("sale")?.trim() || "";
    const nhaXe = searchParams.get("nhaXe")?.trim() || "";
    const bks = searchParams.get("bks")?.trim() || "";
    const laiXe = searchParams.get("laiXe")?.trim() || "";
    const loaiHangFilter = searchParams.get("loaiHang")?.trim() || "";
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
      // Parse YYYY-MM-DD directly as UTC 00:00:00 (supports start_end, start_, _end, or single date)
      if (ngayKeoVeStr.includes("_")) {
        const [startStr, endStr] = ngayKeoVeStr.split("_");
        const range: { gte?: Date; lt?: Date } = {};
        if (startStr) {
          const startDate = new Date(startStr);
          if (!Number.isNaN(startDate.getTime())) range.gte = startDate;
        }
        if (endStr) {
          const endDate = new Date(endStr);
          if (!Number.isNaN(endDate.getTime())) {
            endDate.setDate(endDate.getDate() + 1);
            range.lt = endDate;
          }
        }
        if (range.gte || range.lt) {
          whereClause.ngayKeoVe = range;
        }
      } else {
        const startOfDay = new Date(ngayKeoVeStr);
        if (!Number.isNaN(startOfDay.getTime())) {
          const nextDay = new Date(startOfDay);
          nextDay.setDate(nextDay.getDate() + 1);
          whereClause.ngayKeoVe = {
            gte: startOfDay,
            lt: nextDay,
          };
        }
      }
    }

    // Non-admin limit: chỉ được xem các lô hàng từ D-5 đến D+7 (theo giờ VN UTC+7)
    let dateLimitWindow: { min: string; max: string } | null = null;
    if (!isAdmin) {
      const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
      const vnYear = vnNow.getUTCFullYear();
      const vnMonth = vnNow.getUTCMonth();
      const vnDay = vnNow.getUTCDate();

      const minDate = new Date(Date.UTC(vnYear, vnMonth, vnDay - 5));
      const maxDateInclusive = new Date(Date.UTC(vnYear, vnMonth, vnDay + 7));
      const maxDateExclusive = new Date(Date.UTC(vnYear, vnMonth, vnDay + 8));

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

    const andFilters: any[] = [];
    if (soToKhai) {
      andFilters.push({ soToKhai: { contains: soToKhai, mode: "insensitive" } });
    }
    if (soBookBill) {
      andFilters.push({ soBookBill: { contains: soBookBill, mode: "insensitive" } });
    }
    if (soChi) {
      andFilters.push({ soChi: { contains: soChi, mode: "insensitive" } });
    }
    if (saleFilter) {
      const matchingUsers = await prisma.user.findMany({
        where: {
          OR: [
            { hoTen: { contains: saleFilter, mode: "insensitive" } },
            { email: { contains: saleFilter, mode: "insensitive" } },
          ],
        },
        select: { id: true },
      });
      const matchingUserIds = matchingUsers.map((u) => u.id);
      const saleOr: any[] = [
        { saleName: { contains: saleFilter, mode: "insensitive" } },
      ];
      if (matchingUserIds.length > 0) {
        saleOr.push({ saleId: { in: matchingUserIds } });
      }
      andFilters.push({ OR: saleOr });
    }
    if (loaiHangFilter) {
      const lhLower = loaiHangFilter.toLowerCase();
      if (lhLower === "nhapfcl") {
        andFilters.push({
          OR: [
            { loaiHang: { equals: "NhapFCL", mode: "insensitive" } },
            { loaiHang: { equals: "Nhap", mode: "insensitive" } },
          ],
        });
      } else if (lhLower === "nhaplcl") {
        andFilters.push({
          OR: [
            { loaiHang: { equals: "NhapLCL", mode: "insensitive" } },
            { loaiHang: { equals: "Nhap L", mode: "insensitive" } },
          ],
        });
      } else if (lhLower === "xuatfcl") {
        andFilters.push({
          OR: [
            { loaiHang: { equals: "XuatFCL", mode: "insensitive" } },
            { loaiHang: { equals: "Xuat", mode: "insensitive" } },
          ],
        });
      } else if (lhLower === "xuatlcl") {
        andFilters.push({
          OR: [
            { loaiHang: { equals: "XuatLCL", mode: "insensitive" } },
            { loaiHang: { equals: "Xuat L", mode: "insensitive" } },
          ],
        });
      } else if (lhLower === "noidia") {
        andFilters.push({ loaiHang: { equals: "NoiDia", mode: "insensitive" } });
      } else if (lhLower === "chuyenkho") {
        andFilters.push({ loaiHang: { equals: "ChuyenKho", mode: "insensitive" } });
      } else if (lhLower === "chidinh") {
        andFilters.push({
          OR: [
            { loaiHang: { equals: "ChiDinh", mode: "insensitive" } },
            { isHangChiDinh: true },
          ],
        });
      } else if (lhLower === "nhapair") {
        andFilters.push({ loaiHang: { equals: "NhapAIR", mode: "insensitive" } });
      } else if (lhLower === "xuatair") {
        andFilters.push({ loaiHang: { equals: "XuatAIR", mode: "insensitive" } });
      }
    }
    if (nhaXe) {
      const lowerNhaXe = nhaXe.toLowerCase();
      const nhaXeOr: any[] = [
        { tenNhaXeNgoai: { contains: nhaXe, mode: "insensitive" } },
      ];
      if ("vthl".includes(lowerNhaXe) || "nội bộ".includes(lowerNhaXe) || "noi bo".includes(lowerNhaXe)) {
        nhaXeOr.push({ loaiNhaXeChuyen: "noi_bo" });
      }
      andFilters.push({ OR: nhaXeOr });
    }
    if (bks) {
      const matchingXes = await prisma.xe.findMany({
        where: { bienSoXe: { contains: bks, mode: "insensitive" } },
        select: { id: true },
      });
      const matchingXeIds = matchingXes.map((x) => x.id);
      const bksOr: any[] = [
        { bienSoXeNgoai: { contains: bks, mode: "insensitive" } },
      ];
      if (matchingXeIds.length > 0) {
        bksOr.push({ xeId: { in: matchingXeIds } });
      }
      andFilters.push({ OR: bksOr });
    }
    if (laiXe) {
      andFilters.push({
        OR: [
          { laiXeName: { contains: laiXe, mode: "insensitive" } },
          { laiXeNameNgoai: { contains: laiXe, mode: "insensitive" } },
        ],
      });
    }
    if (andFilters.length > 0) {
      whereClause.AND = [...(whereClause.AND || []), ...andFilters];
    }

    // Ordering rule:
    // 1. Ngày kế hoạch (ngayKeoVe desc, null last)
    // 2. Phân loại: Nhập FCL -> Xuất FCL -> Nhập LCL -> Xuất LCL -> Nội địa -> Chuyển kho -> Chỉ định -> Khác
    // 3. Tên khách hàng (cluster identical/similar tenKhachHang together)
    // 4. Số Bill/Booking (cluster identical soBookBill together, newest on top)
    const getOrderTier = (loaiHang: string | null, isHangChiDinh?: boolean): number => {
      const lh = (loaiHang || "").trim().toLowerCase();

      if (lh === "nhapfcl" || lh === "nhap") return 0;
      if (lh === "xuatfcl" || lh === "xuat") return 1;
      if (lh === "nhaplcl" || lh === "nhap l") return 2;
      if (lh === "xuatlcl" || lh === "xuat l") return 3;
      if (lh === "noidia") return 4;
      if (lh === "chuyenkho") return 5;
      if (lh === "chidinh" || isHangChiDinh) return 6;
      if (lh === "nhapair") return 7;
      if (lh === "xuatair") return 8;
      return 9;
    };

    const getDateKey = (d: Date | null): string => {
      if (!d) return "";
      return d.toISOString().slice(0, 10);
    };

    const allMeta = await prisma.loHang.findMany({
      where: whereClause,
      select: {
        id: true,
        loaiHang: true,
        isHangChiDinh: true,
        ngayKeoVe: true,
        tenKhachHang: true,
        soToKhai: true,
        soBookBill: true,
        soChi: true,
        soSeal: true,
        createdAt: true,
      },
    });

    // Detect duplicate values across active orders for: soSeal (SEAL #)
    const DUP_FIELDS = ["soSeal"] as const;
    type DupField = (typeof DUP_FIELDS)[number];
    const normalizeDupValue = (raw: string | null | undefined): string => {
      const trimmed = (raw || "").trim();
      if (!trimmed || trimmed === "-") return "";
      return trimmed.replace(/\s+/g, " ").toLowerCase();
    };

    const valueCounts: Record<DupField, Map<string, number>> = {
      soSeal: new Map(),
    };

    for (const row of allMeta) {
      for (const field of DUP_FIELDS) {
        const norm = normalizeDupValue(row[field]);
        if (norm) {
          valueCounts[field].set(norm, (valueCounts[field].get(norm) || 0) + 1);
        }
      }
    }

    const dupFieldsById = new Map<number, DupField[]>();
    const countsByField: Record<DupField, number> = {
      soSeal: 0,
    };

    for (const row of allMeta) {
      const rowDups: DupField[] = [];
      for (const field of DUP_FIELDS) {
        const norm = normalizeDupValue(row[field]);
        if (norm && (valueCounts[field].get(norm) || 0) >= 2) {
          rowDups.push(field);
          countsByField[field]++;
        }
      }
      if (rowDups.length > 0) {
        dupFieldsById.set(row.id, rowDups);
      }
    }

    const duplicateAlert = {
      totalViolatingOrders: dupFieldsById.size,
      countsByField,
    };

    const totalCount = allMeta.length;

    const compareNewestFirst = (a: { createdAt: Date; id: number }, b: { createdAt: Date; id: number }) => {
      const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
      return timeDiff !== 0 ? timeDiff : b.id - a.id;
    };

    // 1. Group by Ngày kế hoạch (asc: smaller/earlier dates first, empty last)
    const dateBuckets = new Map<string, typeof allMeta>();
    for (const row of allMeta) {
      const dateKey = getDateKey(row.ngayKeoVe);
      const bucket = dateBuckets.get(dateKey);
      if (bucket) bucket.push(row);
      else dateBuckets.set(dateKey, [row]);
    }

    const sortedDateKeys = Array.from(dateBuckets.keys()).sort((a, b) => {
      if (!a && !b) return 0;
      if (!a) return 1;
      if (!b) return -1;
      return a.localeCompare(b);
    });

    const orderedIds: number[] = [];
    for (const dateKey of sortedDateKeys) {
      const dateRows = dateBuckets.get(dateKey)!;

      // 2. Group by Phân loại tier (0..9)
      const tiers: (typeof allMeta)[] = [[], [], [], [], [], [], [], [], [], []];
      for (const row of dateRows) {
        tiers[getOrderTier(row.loaiHang, row.isHangChiDinh)].push(row);
      }

      for (const tierRows of tiers) {
        if (tierRows.length === 0) continue;

        // 3. Group by Tên khách hàng
        const customerGroups = new Map<string, typeof tierRows>();
        for (const row of tierRows) {
          const custKey =
            (row.tenKhachHang || "").trim().replace(/\s+/g, " ").toLowerCase() || `__empty_${row.id}`;
          const group = customerGroups.get(custKey);
          if (group) group.push(row);
          else customerGroups.set(custKey, [row]);
        }

        const sortedCustGroups = Array.from(customerGroups.values()).map((custRows) => {
          // 4. Within each customer, group by Số Bill/Booking
          const billGroups = new Map<string, typeof tierRows>();
          for (const row of custRows) {
            const billKey =
              (row.soBookBill || "").trim().replace(/\s+/g, " ").toLowerCase() || `__empty_bill_${row.id}`;
            const bGroup = billGroups.get(billKey);
            if (bGroup) bGroup.push(row);
            else billGroups.set(billKey, [row]);
          }
          const sortedBillGroups = Array.from(billGroups.values()).map((bg) => {
            bg.sort(compareNewestFirst);
            return bg;
          });
          sortedBillGroups.sort((a, b) => compareNewestFirst(a[0], b[0]));
          return sortedBillGroups.flat();
        });

        sortedCustGroups.sort((a, b) => compareNewestFirst(a[0], b[0]));

        for (const groupRows of sortedCustGroups) {
          for (const row of groupRows) {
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
          {
            ...item,
            xe: item.xeId ? xeMap.get(item.xeId) || null : null,
            duplicateFields: dupFieldsById.get(item.id) || [],
          },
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
      duplicateAlert,
    });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lấy danh sách lô hàng" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const hasPerm = await checkPermission("lo_hang", "them");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const session = await auth();
    const currentUserId = session?.user?.id ? parseInt(String(session.user.id), 10) : null;
    let currentUserDisplayName = session?.user?.name?.trim() || "";
    if (currentUserId && !Number.isNaN(currentUserId)) {
      const dbUser = await prisma.user.findUnique({
        where: { id: currentUserId },
        select: { hoTen: true, email: true },
      });
      if (dbUser?.hoTen?.trim()) {
        currentUserDisplayName = dbUser.hoTen.trim();
      } else if (dbUser?.email && !currentUserDisplayName) {
        currentUserDisplayName = dbUser.email.split("@")[0];
      }
    }

    const body = await req.json();

    if (body.soToKhai !== undefined && body.soToKhai !== null) {
      const soToKhaiStr = String(body.soToKhai).trim();
      if (soToKhaiStr && !/^\d+$/.test(soToKhaiStr)) {
        return NextResponse.json(
          { error: "Số tờ khai chỉ được nhập chữ số tự nhiên (0-9)" },
          { status: 400 }
        );
      }
    }

    if (body.ngayKeoVe) {
      const vnNowCheck = new Date(Date.now() + 7 * 60 * 60 * 1000);
      const vnTodayYMD = vnNowCheck.toISOString().slice(0, 10);
      const inputDateKey = String(body.ngayKeoVe).slice(0, 10);
      if (/^\d{4}-\d{2}-\d{2}$/.test(inputDateKey) && inputDateKey < vnTodayYMD) {
        return NextResponse.json(
          { error: "Không thể thêm lô hàng vào ngày trong quá khứ" },
          { status: 400 }
        );
      }
    }

    interface OrderSpec {
      loaiCont: string;
      soChi: string | null;
      soSeal: string | null;
    }

    const rowsToCreate: OrderSpec[] = [];
    if (Array.isArray(body.transportOrders) && body.transportOrders.length > 0) {
      for (const item of body.transportOrders) {
        const loaiCont = typeof item?.loaiCont === "string" ? item.loaiCont.trim() : "";
        if (!loaiCont) {
          return NextResponse.json(
            { error: "Thông tin vận tải không hợp lệ: loại xe/cont không được trống" },
            { status: 400 }
          );
        }
        const soChiVal = typeof item?.soChi === "string" && item.soChi.trim() ? item.soChi.trim() : null;
        const soSealVal = typeof item?.soSeal === "string" && item.soSeal.trim() ? item.soSeal.trim() : null;
        rowsToCreate.push({ loaiCont, soChi: soChiVal, soSeal: soSealVal });
      }
      if (rowsToCreate.length === 0 || rowsToCreate.length > 100) {
        return NextResponse.json(
          { error: "Tổng số lượng lô hàng tạo mỗi lần phải từ 1 đến 100" },
          { status: 400 }
        );
      }
    } else if (Array.isArray(body.transportItems) && body.transportItems.length > 0) {
      for (const item of body.transportItems) {
        const loaiCont = typeof item?.loaiCont === "string" ? item.loaiCont.trim() : "";
        const qty = Number(item?.soLuong);
        if (!loaiCont || !Number.isInteger(qty) || qty < 1) {
          return NextResponse.json(
            { error: "Thông tin vận tải không hợp lệ: tên loại xe/cont không được trống và số lượng phải là số tự nhiên >= 1" },
            { status: 400 }
          );
        }
        for (let i = 0; i < qty; i++) {
          rowsToCreate.push({
            loaiCont,
            soChi: body.soChi || null,
            soSeal: body.soSeal || null,
          });
        }
      }
      if (rowsToCreate.length === 0 || rowsToCreate.length > 100) {
        return NextResponse.json(
          { error: "Tổng số lượng lô hàng tạo mỗi lần phải từ 1 đến 100" },
          { status: 400 }
        );
      }
    } else {
      const q20 = Math.max(0, parseInt(String(body.soLuongCont20 || 0), 10) || 0);
      const q40 = Math.max(0, parseInt(String(body.soLuongCont40 || 0), 10) || 0);
      const q45 = Math.max(0, parseInt(String(body.soLuongCont45 || 0), 10) || 0);
      const totalCont = q20 + q40 + q45;

      if (totalCont > 1) {
        for (let i = 0; i < q20; i++) rowsToCreate.push({ loaiCont: "20DC", soChi: body.soChi || null, soSeal: body.soSeal || null });
        for (let i = 0; i < q40; i++) rowsToCreate.push({ loaiCont: "40DC", soChi: body.soChi || null, soSeal: body.soSeal || null });
        for (let i = 0; i < q45; i++) rowsToCreate.push({ loaiCont: "45HC", soChi: body.soChi || null, soSeal: body.soSeal || null });
      } else {
        rowsToCreate.push({
          loaiCont: body.loaiCont ? String(body.loaiCont).trim() : "",
          soChi: body.soChi || null,
          soSeal: body.soSeal || null,
        });
      }
    }

    let parsedHangTauId = body.hangTauId ? parseInt(String(body.hangTauId), 10) : null;
    if ((!parsedHangTauId || Number.isNaN(parsedHangTauId)) && typeof body.hangTauText === "string" && body.hangTauText.trim()) {
      const gwName = body.hangTauText.trim();
      const existingGw = await prisma.hangTau.findFirst({
        where: { tenHangTau: { equals: gwName, mode: "insensitive" }, deletedAt: null },
        select: { id: true },
      });
      if (existingGw) {
        parsedHangTauId = existingGw.id;
      } else {
        const createdGw = await prisma.hangTau.create({
          data: { tenHangTau: gwName },
          select: { id: true },
        });
        parsedHangTauId = createdGw.id;
      }
    }
    const parsedCangNangId = body.cangNangId ? parseInt(String(body.cangNangId), 10) : null;
    const parsedCangHaId = body.cangHaId ? parseInt(String(body.cangHaId), 10) : null;

    const created = await prisma.$transaction(async (tx) => {
      const vnNow = new Date(Date.now() + 7 * 60 * 60 * 1000);
      const yy = vnNow.getUTCFullYear().toString().slice(-2);
      const mm = (vnNow.getUTCMonth() + 1).toString().padStart(2, '0');
      const dd = vnNow.getUTCDate().toString().padStart(2, '0');
      const prefix = `HL_${yy}${mm}${dd}`; // HL_261207001

      const latest = await tx.loHang.findFirst({
        where: { maLo: { startsWith: prefix } },
        orderBy: { maLo: "desc" },
        select: { maLo: true },
      });

      const lastSeq = latest ? parseInt(latest.maLo.slice(prefix.length), 10) : 0;
      let nextSeq = Number.isNaN(lastSeq) ? 1 : lastSeq + 1;

      const createdRows = [];
      for (const orderSpec of rowsToCreate) {
        const stt = String(nextSeq++).padStart(3, '0');
        const maLo = `${prefix}${stt}`;

        const row = await tx.loHang.create({
          data: {
            maLo,
            saleId: body.saleId ?? (currentUserId && !Number.isNaN(currentUserId) ? currentUserId : null),
            saleName: body.saleName || currentUserDisplayName || null,
            maKhachHang: body.maKhachHang || null,
            tenKhachHang: body.tenKhachHang ? String(body.tenKhachHang).toUpperCase() : null,
            ngayDongTraHang: body.ngayDongTraHang ? new Date(body.ngayDongTraHang) : null,
            ngayKeoVe: body.ngayKeoVe ? new Date(body.ngayKeoVe) : null,
            gioHenLay: body.gioHenLay || null,
            maChuyenGhep: body.maChuyenGhep || null,
            trangThai: body.trangThai || "chua_gan_xe",
            tenHangHoa: typeof body.tenHangHoa === "string" ? body.tenHangHoa : "",
            soBookBill: body.soBookBill || null,
            soToKhai: body.soToKhai || null,
            soChi: orderSpec.soChi,
            soSeal: orderSpec.soSeal,
            daiLy: body.daiLy || null,
            loaiCont: orderSpec.loaiCont || null,
            loaiHangHoa: body.loaiHangHoa || null,
            loaiHang: body.loaiHang || null,
            isHangChiDinh: Boolean(body.isHangChiDinh),
            soLuongCont20: 0,
            soLuongCont40: 0,
            soLuongCont45: 0,
            baiNang: body.baiNang || null,
            hangTauId: parsedHangTauId && !Number.isNaN(parsedHangTauId) ? parsedHangTauId : null,
            cangNangId: parsedCangNangId && !Number.isNaN(parsedCangNangId) ? parsedCangNangId : null,
            cangHaId: parsedCangHaId && !Number.isNaN(parsedCangHaId) ? parsedCangHaId : null,
            diemDongTraHang: body.diemDongTraHang || null,
            ghiChu: body.ghiChu || null,
            loaiNhaXeChuyen: body.loaiNhaXeChuyen || "noi_bo",
            soCong: body.soCong ? parseFloat(String(body.soCong)) : null,
            loaiXeYeuCau: body.loaiXeYeuCau || null,
            cangNangText: body.cangNangText || null,
            cangHaText: body.cangHaText || null,
            sdtLaiXeNhanh: body.sdtLaiXeNhanh || null,
            giaCuocVanChuyen: body.giaCuocVanChuyen ? parseFloat(String(body.giaCuocVanChuyen)) : null,
          },
          include: { hangTau: true, cangNang: true, cangHa: true },
        });
        createdRows.push(row);
      }

      return createdRows;
    });

    if (created.length === 1) {
      return NextResponse.json({
        data: created[0],
        createdList: created,
        count: 1,
        message: "Tạo lô hàng thành công",
      });
    }

    return NextResponse.json({
      data: created,
      createdList: created,
      count: created.length,
      message: `Đã tạo thành công ${created.length} lô hàng`,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Lỗi tạo lô hàng" }, { status: 500 });
  }
}
