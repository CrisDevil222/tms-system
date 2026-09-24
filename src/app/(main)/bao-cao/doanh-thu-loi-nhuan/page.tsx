"use client";

import { useState, useEffect, useMemo } from "react";
import { usePermissions } from "@/hooks/usePermissions";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import * as XLSX from "xlsx";
import { Download, LayoutDashboard, Truck } from "lucide-react";

export default function BaoCaoDoanhThuPage() {
  const { can, isLoading } = usePermissions();
  const currentYear = new Date().getFullYear();
  
  // States cho Tab 1
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(currentYear.toString());
  
  // States cho Tab 2
  const [dataNhaXe, setDataNhaXe] = useState<any[]>([]);
  const [loadingNhaXe, setLoadingNhaXe] = useState(false);
  const [yearNhaXe, setYearNhaXe] = useState(currentYear.toString());
  const [monthNhaXe, setMonthNhaXe] = useState("");

  const [accessDenied, setAccessDenied] = useState(false);
  const [activeTab, setActiveTab] = useState("tong_hop");

  // Fetch Tab 1
  const fetchDataTongHop = async () => {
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

  // Fetch Tab 2
  const fetchDataNhaXe = async () => {
    setLoadingNhaXe(true);
    try {
      const q = new URLSearchParams({ year: yearNhaXe });
      if (monthNhaXe) q.set("month", monthNhaXe);
      
      const res = await fetch(`/api/bao-cao/doanh-thu-theo-nha-xe?${q.toString()}`);
      if (res.status === 403) {
        setAccessDenied(true);
        setLoadingNhaXe(false);
        return;
      }
      setAccessDenied(false);
      const json = await res.json();
      
      // Calculate total row
      let tong = 0;
      (json.data || []).forEach((d:any) => tong += d.doanhThu);
      
      const tableData = [...(json.data || [])];
      if (tableData.length > 0) {
        tableData.push({
          isTotal: true,
          type: 'total',
          bienSoXe: 'TỔNG CỘNG',
          doanhThu: tong
        });
      }
      
      setDataNhaXe(tableData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingNhaXe(false);
    }
  };

  useEffect(() => {
    if (!isLoading) {
      if (activeTab === "tong_hop") fetchDataTongHop();
      if (activeTab === "theo_nha_xe") fetchDataNhaXe();
    }
  }, [year, yearNhaXe, monthNhaXe, activeTab, isLoading]);

  const handleExportTongHop = () => {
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

  const handleExportNhaXe = () => {
    const ws = XLSX.utils.json_to_sheet(dataNhaXe.map(d => ({
      "Nhà xe/Biển số": d.bienSoXe,
      "Doanh thu": d.doanhThu
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Doanh Thu Theo Nhà Xe");
    XLSX.writeFile(wb, `BaoCao_DoanhThuNhaXe_${yearNhaXe}_${monthNhaXe || 'CaNam'}.xlsx`);
  };

  const columnsTongHop = useMemo(() => [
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

  const columnsNhaXe = useMemo(() => [
    { 
      accessorKey: "bienSoXe", 
      header: "Nhà xe/Biển số", 
      cell: (info: any) => {
        const isTotal = info.row.original.isTotal;
        if (isTotal) return <strong className="text-gray-800 text-base">{info.getValue()}</strong>;
        
        const type = info.row.original.type;
        if (type === 'ngoai') return <span className="text-blue-700 font-semibold">{info.getValue()}</span>;
        if (type === 'chua_gan_xe') return <span className="text-orange-600 font-semibold">{info.getValue()}</span>;
        return <span className="font-medium text-gray-800">{info.getValue()}</span>;
      }
    },
    { 
      accessorKey: "doanhThu", 
      header: "Doanh thu", 
      cell: (info: any) => {
        const isTotal = info.row.original.isTotal;
        const val = info.getValue()?.toLocaleString("vi-VN") + " đ";
        if (isTotal) return <strong className="text-primary-700 text-base">{val}</strong>;
        return <span className="font-semibold text-gray-700">{val}</span>;
      }
    },
  ], []);

  if (accessDenied) return <div className="p-6">Truy cập bị từ chối</div>;

  return (
    <div className="pb-12 space-y-6">
      <PageHeader title="Báo cáo Doanh thu">
        <div className="flex bg-gray-100 p-1 rounded-lg">
           <button 
             onClick={() => setActiveTab('tong_hop')}
             className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'tong_hop' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
           >
             <LayoutDashboard className="w-4 h-4" /> Tổng hợp (Chi phí - Lợi nhuận)
           </button>
           <button 
             onClick={() => setActiveTab('theo_nha_xe')}
             className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 transition-colors ${activeTab === 'theo_nha_xe' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
           >
             <Truck className="w-4 h-4" /> Phân loại theo Nhà xe
           </button>
        </div>
      </PageHeader>

      {activeTab === 'tong_hop' && (
        <div className="px-6 space-y-6">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border shadow-sm">
            <div className="flex gap-4 items-center">
              <div>
                <label className="block text-xs text-gray-500 mb-1 font-medium uppercase">Năm</label>
                <select value={year} onChange={e => setYear(e.target.value)} className="border border-gray-300 px-3 py-1.5 rounded-md text-sm outline-none focus:border-primary-500">
                  {[...Array(10)].map((_, i) => {
                    const y = currentYear - 5 + i;
                    return <option key={y} value={y}>{y}</option>;
                  })}
                </select>
              </div>
            </div>
            
            {can("bao_cao_doanh_thu", "xuatDuLieu") && (
              <button onClick={handleExportTongHop} className="bg-green-600 text-white px-4 py-2 rounded-md text-sm flex items-center gap-2 hover:bg-green-700 transition">
                <Download className="w-4 h-4" /> Xuất Excel
              </button>
            )}
          </div>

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
          <DataTable data={data} columns={columnsTongHop} loading={loading} />
        </div>
      )}

      {activeTab === 'theo_nha_xe' && (
        <div className="px-6 space-y-6">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border shadow-sm">
            <div className="flex gap-4 items-center">
              <div>
                <label className="block text-xs text-gray-500 mb-1 font-medium uppercase">Năm</label>
                <select value={yearNhaXe} onChange={e => setYearNhaXe(e.target.value)} className="border border-gray-300 px-3 py-1.5 rounded-md text-sm outline-none focus:border-primary-500">
                  {[...Array(10)].map((_, i) => {
                    const y = currentYear - 5 + i;
                    return <option key={y} value={y}>{y}</option>;
                  })}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1 font-medium uppercase">Tháng</label>
                <select value={monthNhaXe} onChange={e => setMonthNhaXe(e.target.value)} className="border border-gray-300 px-3 py-1.5 rounded-md text-sm outline-none focus:border-primary-500 min-w-[120px]">
                  <option value="">Cả năm</option>
                  {[...Array(12)].map((_, i) => (
                    <option key={i+1} value={i+1}>Tháng {i+1}</option>
                  ))}
                </select>
              </div>
            </div>
            
            {can("bao_cao_doanh_thu", "xuatDuLieu") && (
              <button onClick={handleExportNhaXe} className="bg-green-600 text-white px-4 py-2 rounded-md text-sm flex items-center gap-2 hover:bg-green-700 transition">
                <Download className="w-4 h-4" /> Xuất Excel
              </button>
            )}
          </div>
          
          <DataTable data={dataNhaXe} columns={columnsNhaXe} loading={loadingNhaXe} />
        </div>
      )}
    </div>
  );
}
