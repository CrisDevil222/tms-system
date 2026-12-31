"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePermissions } from "@/hooks/usePermissions";
import { Package, Truck, UserCircle, Route, CheckCircle2, AlertCircle, FileText, Loader2, ArrowRight, BellRing, ShieldAlert } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { format } from "date-fns";

export default function OverviewDashboard() {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const { can, isLoading: permLoading, canAccessOverview } = usePermissions();

  const [alerts, setAlerts] = useState<any[]>([]);
  const [totalAlerts, setTotalAlerts] = useState(0);
  const [loadingAlerts, setLoadingAlerts] = useState(true);

  // Check if user has any permissions to view alerts
  const canViewAlerts =
    can("tai_xe", "xem") ||
    can("xe", "xem") ||
    can("ro_mooc", "xem") ||
    can("vat_tu_phu_tung", "xem") ||
    can("lo_hang", "xem");

  useEffect(() => {
    if (permLoading) return;
    if (!canAccessOverview) {
      setLoading(false);
      return;
    }

    const loadDashboard = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/dashboard/summary?year=${year}`);
        if (res.status === 403 || res.status === 401) {
          setForbidden(true);
          return;
        }
        const json = await res.json();
        if (json.data) setData(json.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    const timer = setTimeout(loadDashboard, 500);
    return () => clearTimeout(timer);
  }, [year, permLoading, canAccessOverview]);

  useEffect(() => {
    if (permLoading) return;
    if (!canAccessOverview || !canViewAlerts) {
      setLoadingAlerts(false);
      return;
    }
    const loadAlerts = async () => {
      setLoadingAlerts(true);
      try {
        const canViewQuaHan = can("tai_xe", "xem") || can("xe", "xem") || can("ro_mooc", "xem") || can("vat_tu_phu_tung", "xem");
        const canViewLoHang = can("lo_hang", "xem");

        const [quaHanRes, loHangRes] = await Promise.all([
          canViewQuaHan ? fetch('/api/quan-ly-qua-han') : Promise.resolve(null),
          canViewLoHang ? fetch('/api/lo-hang?page=1') : Promise.resolve(null),
        ]);

        let allAlerts: any[] = [];

        if (loHangRes && loHangRes.ok) {
          const loHangJson = await loHangRes.json();
          const dup = loHangJson.duplicateAlert;
          if (dup && dup.totalViolatingOrders > 0) {
            const parts = [
              dup.countsByField?.soSeal > 0 ? `SEAL #: ${dup.countsByField.soSeal}` : "",
            ].filter(Boolean);

            allAlerts.push({
              type: "Lô hàng",
              title: `Sai lệch quản lý lô hàng (${dup.totalViolatingOrders} lô trùng)`,
              desc: parts.length > 0 ? parts.join(" • ") : "Trùng SEAL #",
              date: null,
              time: -1,
              href: "/lo-hang",
              isLoHangDup: true,
            });
          }
        }

        if (quaHanRes && quaHanRes.status !== 403 && quaHanRes.ok) {
          const json = await quaHanRes.json();
          if (json.data) {
            const { vatTuHetHang, taiXeQuaHan, hopDongQuaHan, dangKiemQuaHan } = json.data;
            if (vatTuHetHang) {
              allAlerts = [...allAlerts, ...vatTuHetHang.map((x:any) => ({ type: 'Vật tư', title: x.tenVatTu, desc: `Tồn kho: ${x.soLuongTon}`, date: null, time: 0 }))];
            }
            if (taiXeQuaHan) {
              allAlerts = [...allAlerts, ...taiXeQuaHan.map((x:any) => ({ type: 'GPLX', title: x.hoTen, desc: 'Hết hạn GPLX', date: x.ngayHetHanGPLX, time: new Date(x.ngayHetHanGPLX).getTime() }))];
            }
            if (hopDongQuaHan) {
              allAlerts = [...allAlerts, ...hopDongQuaHan.map((x:any) => ({ type: 'Hợp đồng', title: x.hoTen, desc: 'Hết hạn Hợp đồng', date: x.ngayHetHanHopDong, time: new Date(x.ngayHetHanHopDong).getTime() }))];
            }
            if (dangKiemQuaHan) {
              allAlerts = [...allAlerts, ...dangKiemQuaHan.map((x:any) => ({ type: `Đăng kiểm ${x.loai}`, title: (x.bienSoXe || x.bienSoRoMooc), desc: 'Hết hạn đăng kiểm', date: x.thoiHanDangKiem, time: new Date(x.thoiHanDangKiem).getTime() }))];
            }
          }
        }

        setTotalAlerts(allAlerts.length);
        allAlerts.sort((a, b) => {
          if (a.time === -1 && b.time !== -1) return -1;
          if (b.time === -1 && a.time !== -1) return 1;
          if (!a.time) return -1;
          if (!b.time) return 1;
          return a.time - b.time;
        });

        setAlerts(allAlerts.slice(0, 5));
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingAlerts(false);
      }
    };
    loadAlerts();
  }, [permLoading, canAccessOverview, canViewAlerts, can]);

  if (forbidden || (!permLoading && !canAccessOverview)) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[70vh]">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-2xl p-6 sm:p-8 text-center shadow-sm">
          <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center text-red-600">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">
            Không có quyền truy cập
          </h1>
          <p className="text-sm text-slate-600">
            Danh mục Tổng quan chỉ dành cho tài khoản Admin, Nguyễn Quang Hùng và Phạm Thị Liên.
          </p>
        </div>
      </div>
    );
  }

  const years = Array.from({ length: 5 }).map((_, i) => currentYear - i);

  const StatCard = ({ title, value, icon: Icon, href, colorClass }: any) => (
    <div className="bg-white p-3.5 sm:p-6 rounded-xl sm:rounded-2xl shadow-sm border border-slate-100 flex flex-col h-full hover:shadow-md transition">
      <div className="flex justify-between items-start gap-2 mb-2.5 sm:mb-4">
        <div className={`p-2 sm:p-3 rounded-lg sm:rounded-xl shrink-0 ${colorClass}`}>
          <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
        </div>
        <div className="text-2xl sm:text-3xl font-bold text-slate-800 tabular-nums leading-none">
          {loading ? <div className="h-7 sm:h-9 w-12 sm:w-16 bg-slate-200 animate-pulse rounded"></div> : value}
        </div>
      </div>
      <h3 className="text-xs sm:text-base text-slate-500 font-medium mb-2 sm:mb-4 flex-1 leading-snug">{title}</h3>
      <Link href={href} className="text-xs sm:text-sm font-semibold text-primary-600 hover:text-primary-700 flex items-center group">
        Xem chi tiết <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 ml-1 group-hover:translate-x-1 transition" />
      </Link>
    </div>
  );

  const chartData = data?.soLoHangTheoThang?.map((val: number, idx: number) => ({
    name: `T${idx + 1}`,
    total: val
  })) || [];

  return (
    <div className="min-h-screen bg-slate-50/50 p-3 sm:p-6 lg:p-10 space-y-4 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-row justify-between items-center gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-3xl font-bold text-slate-900 tracking-tight truncate">Tổng quan</h1>
          <p className="text-xs sm:text-base text-slate-500 mt-0.5 sm:mt-1 truncate">Số liệu tổng hợp vận hành TMS</p>
        </div>
        
        <div className="flex items-center gap-1.5 sm:gap-2 bg-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-xl shadow-sm border border-slate-200 shrink-0">
          <label className="text-xs sm:text-sm font-medium text-slate-600 mb-0">Năm:</label>
          <select 
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value))}
            className="border-none bg-transparent outline-none font-bold text-sm sm:text-base text-slate-800 cursor-pointer"
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-2.5 sm:gap-6">
        <StatCard title="Tổng số lô hàng" value={data?.tongSoLoHang} icon={Package} href="/lo-hang" colorClass="bg-blue-50 text-blue-600" />
        <StatCard title="Chưa gán xe" value={data?.soLoHangChuaGanXe} icon={AlertCircle} href="/dieu-xe" colorClass="bg-orange-50 text-orange-600" />
        <StatCard title="Đang vận chuyển" value={data?.soLoHangDangVanChuyen} icon={Route} href="/quan-ly-cont" colorClass="bg-purple-50 text-purple-600" />
        <StatCard title="Hoàn tất" value={data?.soLoHangHoanTat} icon={CheckCircle2} href="/lo-hang?trangThai=hoan_tat" colorClass="bg-green-50 text-green-600" />
        <StatCard title="Xe đang hoạt động" value={data?.soXeHoatDong} icon={Truck} href="/xe" colorClass="bg-indigo-50 text-indigo-600" />
        <StatCard title="Tài xế làm việc" value={data?.soTaiXeDangLamViec} icon={UserCircle} href="/tai-xe" colorClass="bg-cyan-50 text-cyan-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-8">
        {/* Chart */}
        <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-100 lg:col-span-2">
          <h2 className="text-base sm:text-lg font-bold text-slate-800 mb-4 sm:mb-6">Số lô hàng theo tháng ({year})</h2>
          <div className="h-60 sm:h-80 w-full">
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

        <div className="space-y-8 flex flex-col">
            {/* Top KH */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex-1 flex flex-col">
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

            {/* Alert Widget */}
            {canViewAlerts && (
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-red-100 flex flex-col flex-1 relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-5">
                  <BellRing className="w-24 h-24 text-red-600" />
                </div>
                <div className="flex justify-between items-center mb-6 relative z-10">
                  <h2 className="text-lg font-bold text-red-800 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5" />
                    Cảnh báo cần xử lý ({totalAlerts})
                  </h2>
                </div>
                
                <div className="flex-1 relative z-10">
                  {loadingAlerts ? (
                    <div className="flex justify-center py-4"><Loader2 className="w-6 h-6 animate-spin text-red-400" /></div>
                  ) : alerts.length > 0 ? (
                    <ul className="space-y-3">
                      {alerts.map((al, idx) => (
                        <li key={idx} className="border-b border-red-50 pb-2 last:border-0">
                          {al.href ? (
                            <Link href={al.href} className="flex justify-between items-center hover:bg-red-50/70 -mx-2 px-2 py-1 rounded-lg transition-colors group">
                              <div>
                                <div className="font-semibold text-red-700 group-hover:text-red-800 text-sm">{al.title} <span className="text-xs font-normal text-slate-500 ml-1">({al.type})</span></div>
                                <div className="text-xs text-red-600">{al.desc}</div>
                              </div>
                              <div className="text-xs font-bold text-red-600 flex items-center gap-1 flex-shrink-0">
                                Kiểm tra <ArrowRight className="w-3.5 h-3.5" />
                              </div>
                            </Link>
                          ) : (
                            <div className="flex justify-between items-center">
                              <div>
                                <div className="font-semibold text-slate-800 text-sm">{al.title} <span className="text-xs font-normal text-slate-500 ml-1">({al.type})</span></div>
                                <div className="text-xs text-red-600">{al.desc}</div>
                              </div>
                              <div className="text-xs font-bold text-slate-700">
                                {al.date ? format(new Date(al.date), 'dd/MM/yyyy') : '--'}
                              </div>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="h-full flex items-center justify-center text-slate-400 text-sm italic py-4">
                      Không có cảnh báo nào cần xử lý
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-red-50 relative z-10 text-center">
                   <Link href="/quan-ly-qua-han" className="text-sm font-semibold text-red-600 hover:text-red-700">
                     Xem tất cả &rarr;
                   </Link>
                </div>
              </div>
            )}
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
