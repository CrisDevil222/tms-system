"use client";

import { useState, useEffect, useMemo } from "react";
import { usePermissions } from "@/hooks/usePermissions";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import * as XLSX from "xlsx";
import { Download, Search } from "lucide-react";
import Combobox from "@/components/ui/Combobox";

export default function BaoCaoSuaChuaPage() {
  const { can, isLoading } = usePermissions();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [xeId, setXeId] = useState<number | null>(null);
  const [xeList, setXeList] = useState([]);

  useEffect(() => {
    fetch("/api/xe").then(r => r.json()).then(d => setXeList(d.data || []));
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (search) q.set("search", search);
      if (fromDate) q.set("fromDate", fromDate);
      if (toDate) q.set("toDate", toDate);
      if (xeId) q.set("xeId", xeId.toString());

      const res = await fetch(`/api/bao-cao/sua-chua?${q.toString()}`);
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
      const timer = setTimeout(fetchData, 500);
      return () => clearTimeout(timer);
    }
  }, [search, fromDate, toDate, xeId, isLoading]);

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(data.map(d => ({
      "ThÃ¡ng": new Date(d.ngaySua).getMonth() + 1,
      "Sá»‘ phiáº¿u": d.soPhieu,
      "NgÃ y sá»­a": new Date(d.ngaySua).toLocaleDateString("vi-VN"),
      "NgÃ y thanh toÃ¡n": d.ngayThanhToan ? new Date(d.ngayThanhToan).toLocaleDateString("vi-VN") : "",
      "Sá»‘ xe": d.xe?.bienSoThanh,
      "RÆ¡-mooc": d.romooc?.bienSoThanh,
      "Loáº¡i": d.loaiSuaChua,
      "NÆ¡i sá»­a": d.noiSuaChua,
      "Háº¡ng má»¥c": d.tenHangMuc,
      "Sá»‘ lÆ°á»£ng": d.soLuong,
      "ÄÆ¡n giÃ¡": d.donGia,
      "ThÃ nh tiá»n": d.thanhTien,
      "Ghi chÃº": d.ghiChu
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sua Chua");
    XLSX.writeFile(wb, `BaoCao_SuaChua.xlsx`);
  };

  const columns = useMemo(() => [
    { accessorKey: "thang", header: "ThÃ¡ng", cell: (info: any) => info.row.original.isTotal ? '' : new Date(info.row.original.ngaySua).getMonth() + 1 },
    { accessorKey: "soPhieu", header: "Sá»‘ phiáº¿u" },
    { accessorKey: "ngaySua", header: "NgÃ y sá»­a", cell: (info: any) => info.row.original.isTotal ? '' : new Date(info.getValue()).toLocaleDateString('vi-VN') },
    { accessorKey: "xeId", header: "Sá»‘ xe", cell: (info: any) => info.row.original.isTotal ? '' : info.row.original.xe?.bienSoThanh },
    { accessorKey: "loaiSuaChua", header: "Loáº¡i sá»­a chá»¯a" },
    { accessorKey: "tenHangMuc", header: "TÃªn háº¡ng má»¥c" },
    { accessorKey: "soLuong", header: "Sá»‘ lÆ°á»£ng" },
    { accessorKey: "donGia", header: "ÄÆ¡n giÃ¡", cell: (info: any) => info.getValue() !== undefined ? info.getValue().toLocaleString('vi-VN') + ' Ä‘' : '' },
    { accessorKey: "thanhTien", header: "ThÃ nh tiá»n", cell: (info: any) => info.getValue() !== undefined ? info.getValue().toLocaleString('vi-VN') + ' Ä‘' : '' },
  ], []);

  const totalSL = useMemo(() => data.reduce((sum, item) => sum + (item.soLuong || 0), 0), [data]);
  const totalTT = useMemo(() => data.reduce((sum, item) => sum + (item.thanhTien || 0), 0), [data]);

  const aggregatedData = [...data, { id: 'TOTAL_ROW', isTotal: true, soLuong: totalSL, thanhTien: totalTT, tenHangMuc: 'Tá»”NG Cá»˜NG' }];

  if (accessDenied) return <div className="p-6">Truy cáº­p bá»‹ tá»« chá»‘i</div>;

  return (
    <div className="pb-12 space-y-6">
      <PageHeader title="BÃ¡o cÃ¡o Sá»­a chá»¯a">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} className="border px-3 py-2 rounded-md text-sm" />
            <span>-</span>
            <input type="date" value={toDate} onChange={e => setToDate(e.target.value)} className="border px-3 py-2 rounded-md text-sm" />
          </div>
          <div className="w-48">
            <Combobox
              options={xeList.map((x: any) => ({ value: x.id, label: x.bienSoThanh }))}
              value={xeId ? xeId.toString() : undefined}
              onChange={(val) => setXeId(val ? parseInt(val as string) : null)}
              placeholder="Chá»n xe..."
            />
          </div>
          <div className="relative">
            <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="TÃ¬m kiáº¿m..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 pr-4 py-2 border rounded-md text-sm"
            />
          </div>
          {can("bao_cao_sua_chua", "xuatDuLieu") && (
            <button onClick={handleExport} className="bg-green-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-green-700 text-sm font-medium">
              <Download className="w-4 h-4" /> Xuáº¥t Excel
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

