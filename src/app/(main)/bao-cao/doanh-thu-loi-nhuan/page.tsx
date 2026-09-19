"use client";

import { useState, useEffect, useMemo } from "react";
import { usePermissions } from "@/hooks/usePermissions";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import * as XLSX from "xlsx";
import { Download } from "lucide-react";

export default function BaoCaoDoanhThuPage() {
  const { can, isLoading } = usePermissions();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear.toString());
  const [accessDenied, setAccessDenied] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/bao-cao/doanh-thu-loi-nhuan?year=${year}`);
      if (res.status === 403) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }
      setAccessDenied(false);
      const json = await res.json();
      setData(json.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoading) {
      fetchData();
    }
  }, [year, isLoading]);

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(data.map(d => ({
      "Tháng": `Tháng ${d.thang}`,
      "Tổng doanh thu": d.tongDoanhThu,
      "Chi phí dầu": d.tongChiPhiDau,
      "Chi phí sửa chữa": d.tongChiPhiSuaChua,
      "Chi phí lương": d.tongChiPhiLuong,
      "Lợi nhuận": d.loiNhuan
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Doanh Thu Lợi Nhuận");
    XLSX.writeFile(wb, `BaoCao_DoanhThuLoiNhuan_${year}.xlsx`);
  };

  const columns = useMemo(() => [
    { accessorKey: "thang", header: "Tháng", cell: (info: any) => `Tháng ${info.getValue()}` },
    { accessorKey: "tongDoanhThu", header: "Tổng doanh thu", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "tongChiPhiDau", header: "Chi phí dầu", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "tongChiPhiSuaChua", header: "Chi phí sửa chữa", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "tongChiPhiLuong", header: "Chi phí lương", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "loiNhuan", header: "Lợi nhuận", cell: (info: any) => {
      const val = info.getValue();
      return <strong className={val >= 0 ? "text-green-600" : "text-red-600"}>{val?.toLocaleString("vi-VN")} đ</strong>;
    }}
  ], []);

  if (accessDenied) return <div className="p-6">Truy cập bị từ chối</div>;

  return (
    <div className="pb-12 space-y-6">
      <PageHeader title="Báo cáo Doanh thu - Chi phí">
        <div className="flex items-center gap-4">
          <select value={year} onChange={e => setYear(e.target.value)} className="border px-3 py-2 rounded-md">
            {[...Array(10)].map((_, i) => {
              const y = currentYear - 5 + i;
              return <option key={y} value={y}>{y}</option>;
            })}
          </select>
          {can("bao_cao_doanh_thu", "xuatDuLieu") && (
            <button onClick={handleExport} className="bg-green-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-green-700">
              <Download className="w-4 h-4" /> Xuất Excel
            </button>
          )}
        </div>
      </PageHeader>

      <div className="px-6 space-y-6">
        {!loading && data.length > 0 && (
          <div className="bg-white p-4 rounded-xl shadow-sm border h-96">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="thang" tickFormatter={(v) => `T${v}`} />
                <YAxis tickFormatter={(v) => `${(v/1000000).toFixed(0)}M`} />
                <Tooltip formatter={(value: any) => value.toLocaleString("vi-VN") + " đ"} />
                <Legend />
                <Bar dataKey="tongDoanhThu" name="Doanh thu" fill="#3b82f6" />
                <Bar dataKey="tongChiPhiDau" name="CP Dầu" fill="#f59e0b" stackId="a" />
                <Bar dataKey="tongChiPhiSuaChua" name="CP Sửa chữa" fill="#ef4444" stackId="a" />
                <Bar dataKey="tongChiPhiLuong" name="CP Lương" fill="#8b5cf6" stackId="a" />
                <Bar dataKey="loiNhuan" name="Lợi nhuận" fill="#10b981" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <DataTable data={data} columns={columns} loading={loading} />
      </div>
    </div>
  );
}
