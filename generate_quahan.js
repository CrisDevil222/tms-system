const fs = require('fs');
const path = require('path');

const apiDir = path.join('C:/project2/src/app/api/quan-ly-qua-han');
fs.mkdirSync(apiDir, { recursive: true });

const routeCode = `import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const isAllowed = await checkPermission("quan_ly_qua_han", "xem");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    // 1. Vật tư hết hàng (số lượng tồn <= 0)
    const vatTuHetHang = await prisma.vatTuPhuTung.findMany({
      where: { soLuongTon: { lte: 0 } },
      orderBy: { maVatTu: 'asc' }
    });

    // 2. GPLX sắp hết hạn (<= 30 ngày) hoặc đã hết hạn
    const today = new Date();
    const futureDate = new Date();
    futureDate.setDate(today.getDate() + 30);

    const taiXeQuaHan = await prisma.taiXe.findMany({
      where: {
        ngayHetHanGPLX: {
          lte: futureDate
        },
        trangThai: "dang_lam_viec"
      },
      orderBy: { ngayHetHanGPLX: 'asc' }
    });

    return NextResponse.json({
      data: {
        vatTuHetHang,
        taiXeQuaHan
      }
    });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}
`;

fs.writeFileSync(path.join(apiDir, 'route.ts'), routeCode);

const uiDir = path.join('C:/project2/src/app/(main)/quan-ly-qua-han');
fs.mkdirSync(uiDir, { recursive: true });

const pageCode = `"use client";
import { usePermissions } from "@/hooks/usePermissions";
import { useState, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Link from "next/link";
import { AlertCircle, FileWarning } from "lucide-react";

export default function QuanLyQuaHanPage() {
  const { can } = usePermissions();
  const [data, setData] = useState<any>({ vatTuHetHang: [], taiXeQuaHan: [] });
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/quan-ly-qua-han");
        if (res.status === 403) {
          setAccessDenied(true);
          setLoading(false);
          return;
        }
        const json = await res.json();
        if (json.data) {
          setData(json.data);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (accessDenied) {
    return (
      <div className="pb-12 space-y-6">
        <PageHeader title="Quản lý quá hạn" />
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-md shadow-sm">
          <div className="ml-4">
            <h3 className="text-lg font-medium text-red-800">Truy cập bị từ chối</h3>
            <p className="mt-2 text-red-700">Bạn không có quyền xem dữ liệu này.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-12 space-y-6">
      <PageHeader 
        title="Quản lý quá hạn / Cảnh báo"
        breadcrumbs={[
          { label: "Sửa chữa", href: "#" },
          { label: "Quản lý quá hạn" }
        ]}
      />

      {loading ? (
        <div className="p-6 text-center text-gray-500">Đang tải dữ liệu...</div>
      ) : (
        <div className="p-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Cột 1: Vật tư hết hàng */}
          <div className="bg-white rounded-xl shadow-sm border border-red-100 overflow-hidden">
            <div className="bg-red-50 border-b border-red-100 p-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <h2 className="font-bold text-red-800">Vật tư hết hàng ({data.vatTuHetHang.length})</h2>
            </div>
            <div className="p-4 overflow-auto max-h-[600px]">
              {data.vatTuHetHang.length === 0 ? (
                <p className="text-gray-500 text-sm italic">Không có vật tư nào hết hàng.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-700 bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 rounded-l-lg">Mã vật tư</th>
                      <th className="px-4 py-2">Tên vật tư</th>
                      <th className="px-4 py-2 text-right">Tồn kho</th>
                      <th className="px-4 py-2 rounded-r-lg"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.vatTuHetHang.map((item: any) => (
                      <tr key={item.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{item.maVatTu}</td>
                        <td className="px-4 py-3">{item.tenVatTu}</td>
                        <td className="px-4 py-3 text-right text-red-600 font-bold">{item.soLuongTon}</td>
                        <td className="px-4 py-3 text-right">
                          <Link href={\`/vat-tu-phu-tung?search=\${item.maVatTu}\`} className="text-primary-600 hover:underline text-xs">Xử lý &rarr;</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Cột 2: GPLX sắp/đã hết hạn */}
          <div className="bg-white rounded-xl shadow-sm border border-amber-100 overflow-hidden">
            <div className="bg-amber-50 border-b border-amber-100 p-4 flex items-center gap-2">
              <FileWarning className="w-5 h-5 text-amber-600" />
              <h2 className="font-bold text-amber-800">GPLX sắp hoặc đã hết hạn ({data.taiXeQuaHan.length})</h2>
            </div>
            <div className="p-4 overflow-auto max-h-[600px]">
              {data.taiXeQuaHan.length === 0 ? (
                <p className="text-gray-500 text-sm italic">Không có GPLX nào cảnh báo.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-700 bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 rounded-l-lg">Tài xế</th>
                      <th className="px-4 py-2">Số GPLX</th>
                      <th className="px-4 py-2">Hạng</th>
                      <th className="px-4 py-2 text-right">Ngày hết hạn</th>
                      <th className="px-4 py-2 rounded-r-lg"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.taiXeQuaHan.map((item: any) => {
                      const isExpired = new Date(item.ngayHetHanGPLX) < new Date();
                      return (
                        <tr key={item.id} className="border-b last:border-0 hover:bg-gray-50">
                          <td className="px-4 py-3 font-medium">{item.hoTen}</td>
                          <td className="px-4 py-3">{item.soGPLX}</td>
                          <td className="px-4 py-3">{item.hangGPLX}</td>
                          <td className={\`px-4 py-3 text-right font-medium \${isExpired ? 'text-red-600' : 'text-amber-600'}\`}>
                            {item.ngayHetHanGPLX ? new Date(item.ngayHetHanGPLX).toLocaleDateString('vi-VN') : "-"}
                            {isExpired && <span className="ml-2 text-[10px] bg-red-100 text-red-700 px-1 py-0.5 rounded">Đã HH</span>}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link href={\`/tai-xe?search=\${item.hoTen}\`} className="text-primary-600 hover:underline text-xs">Xử lý &rarr;</Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
`;

fs.writeFileSync(path.join(uiDir, 'page.tsx'), pageCode);
console.log("QuanLyQuaHan created.");
