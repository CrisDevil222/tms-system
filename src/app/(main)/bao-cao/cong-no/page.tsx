"use client";

import { useState, useEffect, useMemo } from "react";
import { usePermissions } from "@/hooks/usePermissions";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import * as XLSX from "xlsx";
import { Download } from "lucide-react";

export default function BaoCaoCongNoPage() {
  const { can, isLoading } = usePermissions();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/bao-cao/cong-no`);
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
  }, [isLoading]);

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(data.map(d => ({
      "Tên khách hàng": d.tenKhachHang,
      "Tổng phải thu": d.tongPhaiThu,
      "Tổng phải trả": d.tongPhaiTra,
      "Đã thanh toán (Net)": d.daThanhToan,
      "Còn lại (Dư nợ)": d.conLai
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Cong No");
    XLSX.writeFile(wb, `BaoCao_CongNo.xlsx`);
  };

  const columns = useMemo(() => [
    { accessorKey: "tenKhachHang", header: "Tên khách hàng" },
    { accessorKey: "tongPhaiThu", header: "Tổng phải thu", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "tongPhaiTra", header: "Tổng phải trả", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "daThanhToan", header: "Đã thanh toán", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "conLai", header: "Còn lại", cell: (info: any) => {
      const val = info.getValue();
      return <strong className={val > 0 ? "text-red-600" : val < 0 ? "text-blue-600" : "text-green-600"}>{val?.toLocaleString("vi-VN")} đ</strong>;
    }}
  ], []);

  if (accessDenied) return <div className="p-6">Truy cập bị từ chối</div>;

  return (
    <div className="pb-12 space-y-6">
      <PageHeader title="Báo cáo Công nợ tổng hợp">
        {can("bao_cao_cong_no", "xuatDuLieu") && (
          <button onClick={handleExport} className="bg-green-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-green-700 text-sm font-medium">
            <Download className="w-4 h-4" /> Xuất Excel
          </button>
        )}
      </PageHeader>

      <div className="px-6">
        <DataTable data={data} columns={columns} loading={loading} />
      </div>
    </div>
  );
}
