import { checkPermission } from "@/lib/checkPermission";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const hasPerm = await checkPermission("lo_hang", "xem");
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

    return NextResponse.json({ data: loHang });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lấy chi tiết lô hàng" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const hasPerm = await checkPermission("lo_hang", "sua");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });

    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    const body = await req.json();
    
    // Prepare data
    const updateData: any = { ...body };
    if (body.ngayDongTraHang) updateData.ngayDongTraHang = new Date(body.ngayDongTraHang);
    if (body.ngayKeoVe) updateData.ngayKeoVe = new Date(body.ngayKeoVe);
    
    const currentLoHang = await prisma.loHang.findUnique({ where: { id } });
    if (!currentLoHang) {
      return NextResponse.json({ error: "Lô hàng không tồn tại" }, { status: 404 });
    }

    const updatedLoHang = await prisma.$transaction(async (tx) => {
      const updated = await tx.loHang.update({
        where: { id },
        data: updateData
      });

      if (body.trangThai && body.trangThai !== currentLoHang.trangThai) {
        await tx.lichSuTrangThai.create({
          data: {
            loHangId: id,
            trangThaiCu: currentLoHang.trangThai,
            trangThaiMoi: body.trangThai,
            ghiChu: body.ghiChu || ""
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
    
    const deletedLoHang = await prisma.loHang.update({
      where: { id },
      data: { deletedAt: new Date() }
    });

    return NextResponse.json({ data: deletedLoHang, message: "Đã xóa lô hàng" });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa lô hàng" }, { status: 500 });
  }
}
