import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const isAllowed = await checkPermission("ty_gia_tien_te", "xem");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    
    let where: any = {};
    if (search) {
      where = {
        OR: [
          { loaiTienTe: { contains: search } }
        ]
      };
    }
    
    const data = await prisma.tyGiaTienTe.findMany({
      where,
      
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const isAllowed = await checkPermission("ty_gia_tien_te", "them");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    
    
    const duplicate = await prisma.tyGiaTienTe.findFirst({
      where: {
        loaiTienTe: body.loaiTienTe,
        donViQuyDoi: body.donViQuyDoi || "VND",
        ngayApDung: new Date(body.ngayApDung)
      }
    });
    if (duplicate) {
      return NextResponse.json(
        { error: `Tỷ giá ${body.loaiTienTe}->${body.donViQuyDoi || "VND"} ngày ${new Date(body.ngayApDung).toLocaleDateString("vi-VN")} đã tồn tại, vui lòng sửa bản ghi cũ thay vì tạo mới.` },
        { status: 400 }
      );
    }
    
    const data = await prisma.tyGiaTienTe.create({
      data: body
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi tạo bản ghi" }, { status: 500 });
  }
}

