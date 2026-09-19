import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { checkPermission } from "@/lib/checkPermission";

export async function GET(request: Request) {
  const hasPermission = await checkPermission("bao_cao_luong", "xem");
  if (!hasPermission) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const thangLuong = searchParams.get("thangLuong") || "";

  const data = await prisma.luongLaiXe.findMany({
    where: thangLuong ? { thangLuong } : {},
    include: { taiXe: true },
    orderBy: { taiXe: { hoTen: 'asc' } }
  });

  return NextResponse.json({ data });
}
