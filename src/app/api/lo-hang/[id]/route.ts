import { checkPermission, hasUnlimitedLoHangDateAccess } from "@/lib/checkPermission";
import { getVnLoHangDateWindow, formatVnYmdToDmy } from "@/lib/loHangDateLimit";
import { auth } from "@/auth";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const hasPerm = (await checkPermission("lo_hang", "xem")) || (await checkPermission("dieu_xe", "xem"));
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền xem chức năng này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    const loHang = await prisma.loHang.findUnique({
      where: { id },
      include: {
        lichSuTrangThai: {
          orderBy: { createdAt: "desc" }
        }
      }
    });

    if (!loHang) {
      return NextResponse.json({ error: "Không tìm thấy lô hàng" }, { status: 404 });
    }

    const hasUnlimitedDateAccess = await hasUnlimitedLoHangDateAccess();
    if (!hasUnlimitedDateAccess) {
      const window = getVnLoHangDateWindow();
      const session = await auth();
      const currentUserId = session?.user?.id ? parseInt(String(session.user.id), 10) : null;
      const inGeneralViewWindow =
        Boolean(loHang.ngayKeoVe) &&
        loHang.ngayKeoVe! >= window.minDate &&
        loHang.ngayKeoVe! < window.maxDateExclusive;
      const inOwnMutateWindow =
        Boolean(currentUserId && !Number.isNaN(currentUserId) && loHang.saleId === currentUserId) &&
        Boolean(loHang.ngayKeoVe) &&
        loHang.ngayKeoVe! >= window.createMinDate &&
        loHang.ngayKeoVe! < window.createMaxDateExclusive;

      if (!inGeneralViewWindow && !inOwnMutateWindow) {
        return NextResponse.json(
          { error: "Bạn chỉ được phép xem các lô hàng trong phạm vi từ D-10 đến D+7 (hoặc lô do chính bạn tạo trong vòng ±1 tháng)" },
          { status: 403 }
        );
      }
    }

    return NextResponse.json({ data: loHang });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lấy chi tiết lô hàng" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    const body = await req.json();

    const { lichSuGhiChu, hangTauText, ...restBody } = body;
    const keys = Object.keys(restBody);
    const DISPATCH_KEYS = new Set([
      "loaiNhaXeChuyen",
      "xeId",
      "laiXeId",
      "laiXeName",
      "sdtLaiXeNhanh",
      "romoocId",
      "tenNhaXeNgoai",
      "bienSoXeNgoai",
      "trangThai",
    ]);
    const isPhoneOnly = keys.length > 0 && keys.every((k) => k === "sdtLaiXeNhanh" || k === "demDetCy");
    const isDispatchOnly = keys.length > 0 && keys.every((k) => DISPATCH_KEYS.has(k));

    let hasPerm = false;
    if (isPhoneOnly) {
      hasPerm = (await checkPermission("lo_hang", "sua")) || (await checkPermission("dieu_xe", "sua"));
    } else if (isDispatchOnly) {
      hasPerm = (await checkPermission("dieu_xe", "sua")) || (await checkPermission("dieu_xe", "them"));
    } else {
      hasPerm = await checkPermission("lo_hang", "sua");
    }
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    // Prepare data
    const formatPhoneDashed = (phone: string | null | undefined): string | null => {
      const raw = (phone || "").trim();
      if (!raw) return null;
      const digits = raw.replace(/\D/g, "");
      if (digits.length === 10) {
        return `${digits.slice(0, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
      }
      return raw;
    };

    const updateData: any = { ...restBody };
    delete updateData.maLo;

    if (restBody.tenKhachHang !== undefined) {
      updateData.tenKhachHang = restBody.tenKhachHang ? String(restBody.tenKhachHang).toUpperCase() : null;
    }

    if (restBody.laiXeId && restBody.loaiNhaXeChuyen !== "thue_ngoai") {
      if (restBody.sdtLaiXeNhanh) {
        updateData.sdtLaiXeNhanh = formatPhoneDashed(String(restBody.sdtLaiXeNhanh));
      } else {
        const parsedLaiXeId = parseInt(String(restBody.laiXeId), 10);
        if (!Number.isNaN(parsedLaiXeId)) {
          const driver = await prisma.taiXe.findUnique({
            where: { id: parsedLaiXeId },
            select: { soDienThoai: true },
          });
          if (driver?.soDienThoai) {
            updateData.sdtLaiXeNhanh = formatPhoneDashed(driver.soDienThoai);
          }
        }
      }
    } else if (restBody.sdtLaiXeNhanh !== undefined) {
      updateData.sdtLaiXeNhanh = restBody.sdtLaiXeNhanh ? formatPhoneDashed(String(restBody.sdtLaiXeNhanh)) : null;
    }

    if (restBody.tenHangHoa === undefined) {
      delete updateData.tenHangHoa;
    } else if (restBody.tenHangHoa === null) {
      updateData.tenHangHoa = "";
    }

    if (restBody.ngayDongTraHang !== undefined) {
      updateData.ngayDongTraHang = restBody.ngayDongTraHang ? new Date(restBody.ngayDongTraHang) : null;
    }
    if (restBody.ngayKeoVe !== undefined) {
      updateData.ngayKeoVe = restBody.ngayKeoVe ? new Date(restBody.ngayKeoVe) : null;
    }
    if (restBody.hangTauId !== undefined || (typeof hangTauText === "string" && hangTauText.trim())) {
      const parsed = restBody.hangTauId ? parseInt(String(restBody.hangTauId), 10) : null;
      if (parsed && !Number.isNaN(parsed)) {
        updateData.hangTauId = parsed;
      } else if (typeof hangTauText === "string" && hangTauText.trim()) {
        const gwName = hangTauText.trim();
        const existingGw = await prisma.hangTau.findFirst({
          where: { tenHangTau: { equals: gwName, mode: "insensitive" }, deletedAt: null },
          select: { id: true },
        });
        if (existingGw) {
          updateData.hangTauId = existingGw.id;
        } else {
          const createdGw = await prisma.hangTau.create({
            data: { tenHangTau: gwName },
            select: { id: true },
          });
          updateData.hangTauId = createdGw.id;
        }
      } else {
        updateData.hangTauId = null;
      }
    }
    if (restBody.cangNangId !== undefined) {
      const parsed = restBody.cangNangId ? parseInt(String(restBody.cangNangId), 10) : null;
      updateData.cangNangId = parsed && !Number.isNaN(parsed) ? parsed : null;
    }
    if (restBody.cangHaId !== undefined) {
      const parsed = restBody.cangHaId ? parseInt(String(restBody.cangHaId), 10) : null;
      updateData.cangHaId = parsed && !Number.isNaN(parsed) ? parsed : null;
    }

    const currentLoHang = await prisma.loHang.findUnique({ where: { id } });
    if (!currentLoHang) {
      return NextResponse.json({ error: "Lô hàng không tồn tại" }, { status: 404 });
    }

    const hasUnlimitedDateAccess = await hasUnlimitedLoHangDateAccess();
    if (!hasUnlimitedDateAccess) {
      const window = getVnLoHangDateWindow();
      const inCurrentMutateWindow =
        Boolean(currentLoHang.ngayKeoVe) &&
        currentLoHang.ngayKeoVe! >= window.createMinDate &&
        currentLoHang.ngayKeoVe! < window.createMaxDateExclusive;

      if (!inCurrentMutateWindow) {
        return NextResponse.json(
          {
            error: `Tài khoản thường chỉ được phép sửa lô hàng trong phạm vi 1 tháng quá khứ đến 1 tháng tương lai (từ ${formatVnYmdToDmy(window.createMin)} đến ${formatVnYmdToDmy(window.createMax)})`,
          },
          { status: 403 }
        );
      }

      if (restBody.ngayKeoVe) {
        const inputDateKey = String(restBody.ngayKeoVe).slice(0, 10);
        if (
          /^\d{4}-\d{2}-\d{2}$/.test(inputDateKey) &&
          (inputDateKey < window.createMin || inputDateKey > window.createMax)
        ) {
          return NextResponse.json(
            {
              error: `Ngày kế hoạch mới phải nằm trong phạm vi 1 tháng quá khứ đến 1 tháng tương lai (từ ${formatVnYmdToDmy(window.createMin)} đến ${formatVnYmdToDmy(window.createMax)})`,
            },
            { status: 400 }
          );
        }
      }
    }

    const updatedLoHang = await prisma.$transaction(async (tx) => {
      const updated = await tx.loHang.update({
        where: { id },
        data: updateData
      });

      if (restBody.trangThai && restBody.trangThai !== currentLoHang.trangThai) {
        await tx.lichSuTrangThai.create({
          data: {
            loHangId: id,
            trangThaiCu: currentLoHang.trangThai,
            trangThaiMoi: restBody.trangThai,
            ghiChu: lichSuGhiChu || restBody.ghiChu || ""
          }
        });
      }
      return updated;
    });

    return NextResponse.json({ data: updatedLoHang, message: "Cập nhật lô hàng thành công" });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật lô hàng" }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const hasPerm = await checkPermission("lo_hang", "xoa");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);

    const currentLoHang = await prisma.loHang.findUnique({
      where: { id },
      select: { id: true, ngayKeoVe: true },
    });
    if (!currentLoHang) {
      return NextResponse.json({ error: "Lô hàng không tồn tại" }, { status: 404 });
    }

    const hasUnlimitedDateAccess = await hasUnlimitedLoHangDateAccess();
    if (!hasUnlimitedDateAccess) {
      const window = getVnLoHangDateWindow();
      const inMutateWindow =
        Boolean(currentLoHang.ngayKeoVe) &&
        currentLoHang.ngayKeoVe! >= window.createMinDate &&
        currentLoHang.ngayKeoVe! < window.createMaxDateExclusive;
      if (!inMutateWindow) {
        return NextResponse.json(
          {
            error: `Tài khoản thường chỉ được phép xóa lô hàng trong phạm vi 1 tháng quá khứ đến 1 tháng tương lai (từ ${formatVnYmdToDmy(window.createMin)} đến ${formatVnYmdToDmy(window.createMax)})`,
          },
          { status: 403 }
        );
      }
    }
    
    const deletedLoHang = await prisma.loHang.update({
      where: { id },
      data: { deletedAt: new Date() }
    });

    return NextResponse.json({ data: deletedLoHang, message: "Đã xóa lô hàng" });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa lô hàng" }, { status: 500 });
  }
}
