"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePermissions } from "@/hooks/usePermissions";
import { Package, Truck, UserCircle, Route, Box, CheckCircle2, AlertCircle, FileText, Loader2, ArrowRight } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export default function Home() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { can } = usePermissions();

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/dashboard/summary?year=${year}`);
        const json = await res.json();
        if (json.data) setData(json.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    // Add 500ms delay for simulation/debounce check
    const timer = setTimeout(loadDashboard, 500);
    return () => clearTimeout(timer);
  }, [year]);

  const years = Array.from({ length: 5 }).map((_, i) => currentYear - i);

  const StatCard = ({ title, value, icon: Icon, href, colorClass }: any) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col h-full hover:shadow-md transition">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${colorClass}`}>
          <Icon className="w-6 h-6" />
        </div>
        <div className="text-3xl font-bold text-slate-800">
          {loading ? <div className="h-9 w-16 bg-slate-200 animate-pulse rounded"></div> : value}
        </div>
      </div>
      <h3 className="text-slate-500 font-medium mb-4 flex-1">{title}</h3>
      <Link href={href} className="text-sm font-semibold text-primary-600 hover:text-primary-700 flex items-center group">
        Xem chi tiết <ArrowRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition" />
      </Link>
    </div>
  );

  const chartData = data?.soLoHangTheoThang?.map((val: number, idx: number) => ({
    name: `T${idx + 1}`,
    total: val
  })) || [];

  return (
    <div className="min-h-screen bg-slate-50/50 p-6 sm:p-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Tổng quan</h1>
          <p className="text-slate-500 mt-1">Số liệu tổng hợp vận hành TMS</p>
        </div>
        
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-sm border border-slate-200">
          <label className="text-sm font-medium text-slate-600">Năm:</label>
          <select 
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value))}
            className="border-none bg-transparent outline-none font-bold text-slate-800 cursor-pointer"
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
        <StatCard title="Tổng số lô hàng" value={data?.tongSoLoHang} icon={Package} href="/lo-hang" colorClass="bg-blue-50 text-blue-600" />
        <StatCard title="Chưa gán xe" value={data?.soLoHangChuaGanXe} icon={AlertCircle} href="/dieu-xe" colorClass="bg-orange-50 text-orange-600" />
        <StatCard title="Đang vận chuyển" value={data?.soLoHangDangVanChuyen} icon={Route} href="/quan-ly-cont" colorClass="bg-purple-50 text-purple-600" />
        <StatCard title="Hoàn tất" value={data?.soLoHangHoanTat} icon={CheckCircle2} href="/lo-hang?trangThai=hoan_tat" colorClass="bg-green-50 text-green-600" />
        <StatCard title="Xe đang hoạt động" value={data?.soXeHoatDong} icon={Truck} href="/xe" colorClass="bg-indigo-50 text-indigo-600" />
        <StatCard title="Tài xế làm việc" value={data?.soTaiXeDangLamViec} icon={UserCircle} href="/tai-xe" colorClass="bg-cyan-50 text-cyan-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Chart */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2">
          <h2 className="text-lg font-bold text-slate-800 mb-6">Số lô hàng theo tháng ({year})</h2>
          <div className="h-80 w-full">
            {loading ? (
              <div className="w-full h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 13 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 13 }} />
                  <Tooltip 
                    cursor={{ fill: '#F1F5F9' }} 
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="total" fill="#0EA5E9" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Top KH */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
          <h2 className="text-lg font-bold text-slate-800 mb-6">Top 5 Khách hàng ({year})</h2>
          
          <div className="flex-1">
            {loading ? (
              <div className="space-y-4">
                {[1,2,3,4,5].map(i => (
                  <div key={i} className="flex justify-between items-center">
                    <div className="w-32 h-5 bg-slate-100 animate-pulse rounded"></div>
                    <div className="w-10 h-5 bg-slate-100 animate-pulse rounded"></div>
                  </div>
                ))}
              </div>
            ) : data?.top5KhachHang?.length > 0 ? (
              <ul className="space-y-4">
                {data.top5KhachHang.map((kh: any, idx: number) => (
                  <li key={idx} className="flex justify-between items-center group">
                    <div className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center text-xs font-bold">
                        {idx + 1}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-800">{kh.tenKhachHang || kh.maKhachHang}</div>
                        <div className="text-xs text-slate-500">{kh.maKhachHang}</div>
                      </div>
                    </div>
                    <div className="font-bold text-primary-600 bg-primary-50 px-3 py-1 rounded-full text-sm">
                      {kh.count} lô
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                Không có dữ liệu
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick shortcuts */}
      <div className="pt-4 border-t border-slate-200">
        <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Truy cập nhanh</h2>
        <div className="flex gap-4">
          <Link href="/lo-hang" className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 rounded-xl hover:border-primary-300 hover:shadow-sm transition group">
            <Package className="w-5 h-5 text-slate-400 group-hover:text-primary-500" />
            <span className="font-medium text-slate-700">Quản lý Lô Hàng</span>
          </Link>
          <Link href="/templates" className="flex items-center gap-2 px-5 py-3 bg-white border border-slate-200 rounded-xl hover:border-primary-300 hover:shadow-sm transition group">
            <FileText className="w-5 h-5 text-slate-400 group-hover:text-primary-500" />
            <span className="font-medium text-slate-700">Mẫu Đơn Phiếu</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

