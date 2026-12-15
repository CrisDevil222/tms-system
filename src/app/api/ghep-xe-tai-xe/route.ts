import { checkPermission } from "@/lib/checkPermission";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const hasPerm = await checkPermission("dieu_xe", "xem");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền xem chức năng này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    
    // Default fetch all or search by bien so
    const data = await prisma.ghepXeTaiXe.findMany({
      include: {
        xe: true,
        romooc: true,
        taiXe: true
      },
      orderBy: { updatedAt: 'desc' }
    });

    if (search) {
       // local filtering for simplicity if needed, but not required
       // just return all
    }
    
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const hasPerm = (await checkPermission("dieu_xe", "them")) || (await checkPermission("dieu_xe", "sua"));
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const body = await req.json();
    const parsedXeId = parseInt(String(body.xeId), 10);
    if (!body.xeId || Number.isNaN(parsedXeId)) {
      return NextResponse.json({ error: "Vui lòng chọn xe hợp lệ" }, { status: 400 });
    }
    const parsedRomoocId = body.romoocId ? parseInt(String(body.romoocId), 10) : null;
    const parsedTaiXeId = body.taiXeId ? parseInt(String(body.taiXeId), 10) : null;

    // upsert by xeId
    const data = await prisma.ghepXeTaiXe.upsert({
      where: { xeId: parsedXeId },
      update: {
        romoocId: parsedRomoocId && !Number.isNaN(parsedRomoocId) ? parsedRomoocId : null,
        taiXeId: parsedTaiXeId && !Number.isNaN(parsedTaiXeId) ? parsedTaiXeId : null,
        ghiChu: body.ghiChu || null,
      },
      create: {
        xeId: parsedXeId,
        romoocId: parsedRomoocId && !Number.isNaN(parsedRomoocId) ? parsedRomoocId : null,
        taiXeId: parsedTaiXeId && !Number.isNaN(parsedTaiXeId) ? parsedTaiXeId : null,
        ghiChu: body.ghiChu || null,
      },
    });
    return NextResponse.json({ data });
  } catch (error: any) {
    console.error("POST /api/ghep-xe-tai-xe error:", error);
    return NextResponse.json({ error: error?.message || "Lỗi tạo bản ghi" }, { status: 500 });
  }
}
