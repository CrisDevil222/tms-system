import { checkPermission } from "@/lib/checkPermission";
import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const hasPerm = (await checkPermission("cang_depot", "xem")) || (await checkPermission("lo_hang", "xem")) || (await checkPermission("dieu_xe", "xem"));
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền xem chức năng này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    
    let where = {};
    
    if (search) {
      where = {
        OR: [
          { tenCang: { contains: search, mode: "insensitive" } },
          { diaChi: { contains: search, mode: "insensitive" } }
        ]
      };
    }
    
    const data = await prisma.cangDepot.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    });

    const sortedData = [...data].sort((a, b) => {
      const aName = (a.tenCang || "").trim();
      const bName = (b.tenCang || "").trim();
      if (aName === "-" && bName !== "-") return -1;
      if (bName === "-" && aName !== "-") return 1;
      return aName.localeCompare(bName, "vi", { sensitivity: "base" });
    });

    return NextResponse.json({ data: sortedData });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const hasPerm = await checkPermission("cang_depot", "them");
    if (!hasPerm) return new Response(JSON.stringify({ error: "Bạn không có quyền thực hiện thao tác này" }), { status: 403, headers: { "Content-Type": "application/json" } });

    const body = await req.json();
    
    const data = await prisma.cangDepot.create({
      data: body
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi tạo bản ghi" }, { status: 500 });
  }
}

