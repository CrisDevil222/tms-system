import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const isAllowed = await checkPermission("bao_cao_doanh_thu", "xem");
    if (!isAllowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const year = searchParams.get("year");
    const month = searchParams.get("month");

    let whereClause: any = {};
    if (year) {
      const y = parseInt(year);
      if (month) {
        const m = parseInt(month);
        whereClause.createdAt = {
          gte: new Date(y, m - 1, 1),
          lt: new Date(y, m, 1),
        };
      } else {
        whereClause.createdAt = {
          gte: new Date(y, 0, 1),
          lt: new Date(y + 1, 0, 1),
        };
      }
    }

    // Use Prisma groupBy to aggregate revenue without fetching all individual LoHang records
    const groupedData = await prisma.loHang.groupBy({
      by: ['xeId'],
      _sum: {
        giaCuocVanChuyen: true,
      },
      where: whereClause
    });

    const xeIds = groupedData.filter(g => g.xeId !== null).map(g => g.xeId as number);
    const xes = await prisma.xe.findMany({
      where: { id: { in: xeIds } },
      select: { id: true, bienSoXe: true, loaiNhaXe: true }
    });

    const xeMap = new Map(xes.map(x => [x.id, x]));

    const resultList: any[] = [];
    let tongNhaXeNgoai = 0;
    let tongChuaGanXe = 0;

    groupedData.forEach(item => {
      const sum = item._sum.giaCuocVanChuyen || 0;
      if (sum === 0) return;

      if (!item.xeId) {
        tongChuaGanXe += sum;
      } else {
        const xe = xeMap.get(item.xeId);
        if (xe?.loaiNhaXe === "ngoai") {
          tongNhaXeNgoai += sum;
        } else {
          // noi_bo or unclassified
          resultList.push({
            type: "noi_bo",
            bienSoXe: xe?.bienSoXe || "Không rõ",
            doanhThu: sum
          });
        }
      }
    });

    // Sort noi_bo descending
    resultList.sort((a, b) => b.doanhThu - a.doanhThu);

    // Append ngoai and chua_gan_xe at the end
    if (tongNhaXeNgoai > 0) {
      resultList.push({
        type: "ngoai",
        bienSoXe: "Nhà xe ngoài",
        doanhThu: tongNhaXeNgoai
      });
    }

    if (tongChuaGanXe > 0) {
      resultList.push({
        type: "chua_gan_xe",
        bienSoXe: "Chưa gán xe",
        doanhThu: tongChuaGanXe
      });
    }

    return NextResponse.json({ data: resultList });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}
