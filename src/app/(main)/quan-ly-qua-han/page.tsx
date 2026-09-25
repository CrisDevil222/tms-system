"use client";
import { usePermissions } from "@/hooks/usePermissions";
import { useState, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import Link from "next/link";
import { AlertCircle, FileWarning, Briefcase, FileCheck } from "lucide-react";
import { format } from "date-fns";

export default function QuanLyQuaHanPage() {
  const { can } = usePermissions();
  const [data, setData] = useState<any>({ vatTuHetHang: [], taiXeQuaHan: [], hopDongQuaHan: [], dangKiemQuaHan: [], hopDongKinhTeKhachHangQuaHan: [] });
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
          { label: "Điều hành", href: "#" },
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
              <h2 className="font-bold text-red-800">Vật tư hết hàng ({data.vatTuHetHang?.length || 0})</h2>
            </div>
            <div className="p-4 overflow-auto max-h-[400px]">
              {!data.vatTuHetHang || data.vatTuHetHang.length === 0 ? (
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
                          <Link href={`/vat-tu-phu-tung?search=${item.maVatTu}`} className="text-primary-600 hover:underline text-xs">Xử lý &rarr;</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Cột 2: GPLX */}
          <div className="bg-white rounded-xl shadow-sm border border-orange-100 overflow-hidden">
            <div className="bg-orange-50 border-b border-orange-100 p-4 flex items-center gap-2">
              <FileWarning className="w-5 h-5 text-orange-600" />
              <h2 className="font-bold text-orange-800">GPLX sắp hết hạn ({data.taiXeQuaHan?.length || 0})</h2>
            </div>
            <div className="p-4 overflow-auto max-h-[400px]">
              {!data.taiXeQuaHan || data.taiXeQuaHan.length === 0 ? (
                <p className="text-gray-500 text-sm italic">Không có GPLX nào sắp hết hạn.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-700 bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 rounded-l-lg">Họ tên</th>
                      <th className="px-4 py-2">SĐT</th>
                      <th className="px-4 py-2">Ngày hết hạn</th>
                      <th className="px-4 py-2 rounded-r-lg"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.taiXeQuaHan.map((item: any) => (
                      <tr key={item.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{item.hoTen}</td>
                        <td className="px-4 py-3">{item.soDienThoai}</td>
                        <td className="px-4 py-3 text-orange-600 font-bold">{format(new Date(item.ngayHetHanGPLX), "dd/MM/yyyy")}</td>
                        <td className="px-4 py-3 text-right">
                          <Link href={`/tai-xe?search=${item.hoTen}`} className="text-primary-600 hover:underline text-xs">Xử lý &rarr;</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Cột 3: Hợp đồng lao động */}
          <div className="bg-white rounded-xl shadow-sm border border-blue-100 overflow-hidden">
            <div className="bg-blue-50 border-b border-blue-100 p-4 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-blue-600" />
              <h2 className="font-bold text-blue-800">Hợp đồng LĐ sắp hết hạn ({data.hopDongQuaHan?.length || 0})</h2>
            </div>
            <div className="p-4 overflow-auto max-h-[400px]">
              {!data.hopDongQuaHan || data.hopDongQuaHan.length === 0 ? (
                <p className="text-gray-500 text-sm italic">Không có Hợp đồng nào sắp hết hạn.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-700 bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 rounded-l-lg">Họ tên</th>
                      <th className="px-4 py-2">SĐT</th>
                      <th className="px-4 py-2">Ngày hết hạn</th>
                      <th className="px-4 py-2 rounded-r-lg"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.hopDongQuaHan.map((item: any) => (
                      <tr key={item.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">{item.hoTen}</td>
                        <td className="px-4 py-3">{item.soDienThoai}</td>
                        <td className="px-4 py-3 text-blue-600 font-bold">{format(new Date(item.ngayHetHanHopDong), "dd/MM/yyyy")}</td>
                        <td className="px-4 py-3 text-right">
                          <Link href={`/tai-xe?search=${item.hoTen}`} className="text-primary-600 hover:underline text-xs">Xử lý &rarr;</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Cột 4: Đăng kiểm */}
          <div className="bg-white rounded-xl shadow-sm border border-purple-100 overflow-hidden">
            <div className="bg-purple-50 border-b border-purple-100 p-4 flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-purple-600" />
              <h2 className="font-bold text-purple-800">Đăng kiểm sắp hết hạn ({data.dangKiemQuaHan?.length || 0})</h2>
            </div>
            <div className="p-4 overflow-auto max-h-[400px]">
              {!data.dangKiemQuaHan || data.dangKiemQuaHan.length === 0 ? (
                <p className="text-gray-500 text-sm italic">Không có Đăng kiểm nào sắp hết hạn.</p>
              ) : (
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-gray-700 bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 rounded-l-lg">Loại</th>
                      <th className="px-4 py-2">Biển số</th>
                      <th className="px-4 py-2">Ngày hết hạn</th>
                      <th className="px-4 py-2 rounded-r-lg"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.dangKiemQuaHan.map((item: any) => (
                      <tr key={item.loai + '-' + item.id} className="border-b last:border-0 hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium">
                           <span className={`px-2 py-0.5 rounded text-xs font-semibold ${item.loai === 'Xe' ? 'bg-indigo-100 text-indigo-700' : 'bg-pink-100 text-pink-700'}`}>{item.loai}</span>
                        </td>
                        <td className="px-4 py-3 font-bold">{item.bienSoXe || item.bienSoRoMooc}</td>
                        <td className="px-4 py-3 text-purple-600 font-bold">{format(new Date(item.thoiHanDangKiem), "dd/MM/yyyy")}</td>
                        <td className="px-4 py-3 text-right">
                          <Link href={item.loai === 'Xe' ? `/xe?search=${item.bienSoXe}` : `/ro-mooc?search=${item.bienSoRoMooc}`} className="text-primary-600 hover:underline text-xs">Xử lý &rarr;</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>


          {/* Cột 5: Hợp đồng kinh tế khách hàng sắp/đã hết hạn */}
          <div className="bg-white rounded-xl shadow-sm border border-orange-100 overflow-hidden">
            <div className="bg-orange-50 border-b border-orange-100 p-4 flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-orange-600" />
              <h3 className="font-semibold text-orange-800">Hợp đồng kinh tế khách hàng sắp/đã hết hạn</h3>
              <span className="ml-auto bg-orange-100 text-orange-700 py-0.5 px-2.5 rounded-full text-xs font-medium border border-orange-200">
                {data.hopDongKinhTeKhachHangQuaHan?.length || 0}
              </span>
            </div>
            <div className="p-0 max-h-96 overflow-y-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-500 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 font-medium">Khách hàng</th>
                    <th className="px-4 py-3 font-medium">Số hợp đồng</th>
                    <th className="px-4 py-3 font-medium">Ngày hết hạn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.hopDongKinhTeKhachHangQuaHan && data.hopDongKinhTeKhachHangQuaHan.length > 0 ? (
                    data.hopDongKinhTeKhachHangQuaHan.map((item: any) => (
                      <tr key={item.id} className="hover:bg-gray-50 transition-colors group">
                        <td className="px-4 py-3 font-medium text-gray-800">
                          <Link href={`/khach-hang?search=${item.maKhachHang}`} className="text-primary-600 hover:underline">
                            {item.tenKhachHang}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{item.soHopDongKinhTe || "-"}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium ${new Date(item.ngayHetHanHopDongKinhTe) < new Date() ? 'bg-red-50 text-red-700' : 'bg-orange-50 text-orange-700'}`}>
                            {format(new Date(item.ngayHetHanHopDongKinhTe), 'dd/MM/yyyy')}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-gray-500 bg-gray-50/50">
                        Không có hợp đồng nào sắp hết hạn.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
