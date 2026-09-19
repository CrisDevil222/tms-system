import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkPermission } from "@/lib/checkPermission";

export async function GET(request: Request) {
  const hasPermission = await checkPermission("bao_cao_sua_chua", "xem");
  if (!hasPermission) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const fromDate = searchParams.get("fromDate");
  const toDate = searchParams.get("toDate");
  const xeId = searchParams.get("xeId");

  const where: any = {};
  if (search) {
    where.OR = [
      { soPhieu: { contains: search } },
      { noiSuaChua: { contains: search } },
      { tenHangMuc: { contains: search } }
    ];
  }
  if (fromDate && toDate) {
    where.ngaySua = {
      gte: new Date(fromDate),
      lte: new Date(toDate)
    };
  } else if (fromDate) {
    where.ngaySua = { gte: new Date(fromDate) };
  } else if (toDate) {
    where.ngaySua = { lte: new Date(toDate) };
  }

  if (xeId) {
    where.xeId = parseInt(xeId);
  }

  const data = await prisma.thaySuaChua.findMany({
    where,
    include: { xe: true, romooc: true },
    orderBy: { ngaySua: 'desc' }
  });

  return NextResponse.json({ data });
}
