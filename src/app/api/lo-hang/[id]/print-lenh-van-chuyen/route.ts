import { checkPermission } from "@/lib/checkPermission";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const hasPerm = (await checkPermission("lo_hang", "inAn")) || (await checkPermission("dieu_xe", "inAn"));
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền in ấn chức năng này" }), { status: 403, headers: { 'Content-Type': 'application/json' } });
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    const loHang = await prisma.loHang.findUnique({
      where: { id }
    });

    if (!loHang || loHang.deletedAt) {
      return NextResponse.json({ error: "Lô hàng không tồn tại" }, { status: 404 });
    }

    return NextResponse.json({ data: loHang });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi lấy thông tin lô hàng" }, { status: 500 });
  }
}
