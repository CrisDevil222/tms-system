"use client";

import { useState, useEffect, useMemo } from "react";
import { usePermissions } from "@/hooks/usePermissions";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import * as XLSX from "xlsx";
import { Download } from "lucide-react";

export default function BaoCaoLuongLaiXePage() {
  const { can, isLoading } = usePermissions();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  
  const d = new Date();
  const currentMonthStr = `${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  const [thangLuong, setThangLuong] = useState(currentMonthStr);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/bao-cao/luong-lai-xe?thangLuong=${thangLuong}`);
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
  }, [thangLuong, isLoading]);

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(data.map(d => ({
      "Tài xế": d.taiXe?.hoTen,
      "Lương cơ bản": d.luongCoBan,
      "Tổng thu": d.tongThu,
      "Tổng chi": d.tongChi,
      "Tạm ứng trừ": d.tamUngTruLuong,
      "Thực lĩnh": d.thucLinh,
      "Trạng thái": d.trangThai === 'chua_thanh_toan' ? 'Chưa thanh toán' : 'Đã thanh toán'
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Luong Lai Xe");
    XLSX.writeFile(wb, `BaoCao_LuongLaiXe_${thangLuong}.xlsx`);
  };

  const columns = useMemo(() => [
    { accessorKey: "taiXeId", header: "Tài xế", cell: (info: any) => info.row.original.taiXe?.hoTen || info.row.original.hoTen },
    { accessorKey: "luongCoBan", header: "Lương CB", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "tongThu", header: "Tổng thu", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "tongChi", header: "Tổng chi", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "tamUngTruLuong", header: "Tạm ứng trừ", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "thucLinh", header: "Thực lĩnh", cell: (info: any) => <strong className="text-blue-600">{info.getValue()?.toLocaleString("vi-VN")} đ</strong> },
    { accessorKey: "trangThai", header: "Trạng thái", cell: (info: any) => {
      const val = info.getValue();
      if (!val) return "";
      return (
        <span className={"px-2 py-1 text-xs rounded-full " + (
          val === 'chua_thanh_toan' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
        )}>
          {val === 'chua_thanh_toan' ? 'Chưa thanh toán' : 'Đã thanh toán'}
        </span>
      );
    }}
  ], []);

  const totalThucLinh = useMemo(() => data.reduce((sum, item) => sum + (item.thucLinh || 0), 0), [data]);

  const aggregatedData = [...data, { id: 'TOTAL_ROW', isTotal: true, hoTen: 'TỔNG CỘNG', thucLinh: totalThucLinh }];

  if (accessDenied) return <div className="p-6">Truy cập bị từ chối</div>;

  return (
    <div className="pb-12 space-y-6">
      <PageHeader title="Báo cáo Lương lái xe">
        <div className="flex items-center gap-4">
          <input 
            type="text" 
            placeholder="MM-YYYY"
            value={thangLuong} 
            onChange={e => setThangLuong(e.target.value)} 
            className="border px-3 py-2 rounded-md text-sm w-32"
          />
          {can("bao_cao_luong", "xuatDuLieu") && (
            <button onClick={handleExport} className="bg-green-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-green-700 text-sm font-medium">
              <Download className="w-4 h-4" /> Xuất Excel
            </button>
          )}
        </div>
      </PageHeader>

      <div className="px-6">
        <DataTable data={aggregatedData} columns={columns} loading={loading} />
      </div>
    </div>
  );
}
