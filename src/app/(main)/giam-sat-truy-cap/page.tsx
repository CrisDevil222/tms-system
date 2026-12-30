"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Globe,
  LogIn,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

interface AccessSummary {
  totalVisits: number;
  todayVisits: number;
  uniqueIps: number;
  uniqueUsers: number;
  totalLogins: number;
  days: number;
}

interface DailyPoint {
  date: string;
  label: string;
  visits: number;
  uniqueIps: number;
  logins: number;
}

interface TopIpRow {
  ipAddress: string;
  count: number;
  logins: number;
  lastSeen: string;
  users: string[];
}

interface TopUserRow {
  userEmail: string;
  userName: string;
  count: number;
  logins: number;
  lastIp: string;
  lastSeen: string;
}

interface AccessLogRow {
  id: number;
  userEmail: string | null;
  userName: string | null;
  ipAddress: string;
  path: string;
  userAgent: string | null;
  eventType: string;
  createdAt: string;
}

interface ApiPayload {
  summary: AccessSummary;
  dailySeries: DailyPoint[];
  topIps: TopIpRow[];
  topUsers: TopUserRow[];
  logs: AccessLogRow[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

function formatDateTimeVN(iso: string): string {
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour12: false,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return iso;
  }
}

function parseDeviceLabel(ua: string | null): string {
  if (!ua) return "-";
  const browser = ua.includes("Edg/")
    ? "Edge"
    : ua.includes("Chrome/")
    ? "Chrome"
    : ua.includes("Firefox/")
    ? "Firefox"
    : ua.includes("Safari/")
    ? "Safari"
    : "Khác";
  const os = ua.includes("Windows")
    ? "Windows"
    : ua.includes("Mac OS")
    ? "macOS"
    : ua.includes("Android")
    ? "Android"
    : ua.includes("iPhone") || ua.includes("iPad")
    ? "iOS"
    : ua.includes("Linux")
    ? "Linux"
    : "Khác";
  return `${browser} · ${os}`;
}

export default function GiamSatTruyCapPage() {
  const [days, setDays] = useState<number>(7);
  const [eventType, setEventType] = useState<string>("all");
  const [searchInput, setSearchInput] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [data, setData] = useState<ApiPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [forbidden, setForbidden] = useState<boolean>(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    setForbidden(false);
    try {
      const qs = new URLSearchParams({
        days: String(days),
        eventType,
        search,
        page: String(page),
        limit: "25",
      });
      const res = await fetch(`/api/access-logs?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.status === 403 || res.status === 401) {
        setForbidden(true);
        setData(null);
        return;
      }
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson?.error || "Không tải được dữ liệu giám sát.");
      }
      const json: ApiPayload = await res.json();
      setData(json);
    } catch (e: any) {
      setError(e?.message || "Đã xảy ra lỗi khi tải dữ liệu.");
    } finally {
      setLoading(false);
    }
  }, [days, eventType, search, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  if (forbidden) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[70vh]">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-2xl p-8 text-center shadow-sm">
          <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center text-red-600">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">
            Không có quyền truy cập
          </h1>
          <p className="text-sm text-slate-600">
            Dashboard Giám sát truy cập chỉ dành cho Admin và các tài khoản được cấp quyền.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-6 h-6 text-primary-600" />
            Giám sát truy cập &amp; IP
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Ghi nhận nền (non-priority) số lần truy cập, lượt đăng nhập và địa chỉ IP vào hệ thống.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: "Hôm nay", val: 1 },
            { label: "7 ngày", val: 7 },
            { label: "30 ngày", val: 30 },
            { label: "90 ngày", val: 90 },
          ].map((opt) => (
            <button
              key={opt.val}
              type="button"
              onClick={() => {
                setDays(opt.val);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition cursor-pointer ${
                days === opt.val
                  ? "bg-primary-600 text-white border-primary-600 shadow-sm"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
              }`}
            >
              {opt.label}
            </button>
          ))}

          <button
            type="button"
            onClick={fetchData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Làm mới
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm mb-1">
            <span>Tổng lượt truy cập ({days} ngày)</span>
            <Activity className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {data ? data.summary.totalVisits.toLocaleString("vi-VN") : "—"}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Hôm nay:{" "}
            <span className="font-semibold text-blue-600">
              {data ? data.summary.todayVisits.toLocaleString("vi-VN") : "—"}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm mb-1">
            <span>Địa chỉ IP duy nhất</span>
            <Globe className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {data ? data.summary.uniqueIps.toLocaleString("vi-VN") : "—"}
          </div>
          <div className="text-xs text-slate-500 mt-1">Số IP khác nhau đã ghi nhận</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm mb-1">
            <span>Tài khoản hoạt động</span>
            <Users className="w-4 h-4 text-violet-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {data ? data.summary.uniqueUsers.toLocaleString("vi-VN") : "—"}
          </div>
          <div className="text-xs text-slate-500 mt-1">Tài khoản khác nhau truy cập</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-sm mb-1">
            <span>Lượt đăng nhập</span>
            <LogIn className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {data ? data.summary.totalLogins.toLocaleString("vi-VN") : "—"}
          </div>
          <div className="text-xs text-slate-500 mt-1">Số phiên đăng nhập thành công</div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
        <h2 className="text-base font-semibold text-slate-800 mb-3">
          Lượt truy cập &amp; IP theo ngày
        </h2>
        <div className="h-64 w-full">
          {data && data.dailySeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#475569" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#475569" }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="visits" name="Lượt truy cập" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="uniqueIps" name="IP duy nhất" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="logins" name="Đăng nhập" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              {loading ? "Đang tải biểu đồ..." : "Chưa có dữ liệu truy cập trong khoảng thời gian này."}
            </div>
          )}
        </div>
      </div>

      {/* Top IPs & Top Users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm overflow-x-auto">
          <h2 className="text-base font-semibold text-slate-800 mb-3">
            Top địa chỉ IP truy cập
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500 uppercase">
                <th className="py-2 pr-3">Địa chỉ IP</th>
                <th className="py-2 px-2 text-right">Lượt</th>
                <th className="py-2 px-2 text-right">Đ.nhập</th>
                <th className="py-2 pl-3">Lần gần nhất</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data && data.topIps.length > 0 ? (
                data.topIps.map((row) => (
                  <tr key={row.ipAddress} className="hover:bg-slate-50">
                    <td className="py-2 pr-3 font-mono text-xs text-slate-800">
                      <div>{row.ipAddress}</div>
                      {row.users.length > 0 && (
                        <div className="text-[11px] font-sans text-slate-400 truncate max-w-[240px]">
                          {row.users.join(", ")}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-slate-900">
                      {row.count}
                    </td>
                    <td className="py-2 px-2 text-right text-amber-700">{row.logins}</td>
                    <td className="py-2 pl-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTimeVN(row.lastSeen)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400">
                    Chưa có dữ liệu IP.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm overflow-x-auto">
          <h2 className="text-base font-semibold text-slate-800 mb-3">
            Tài khoản hoạt động nhiều nhất
          </h2>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500 uppercase">
                <th className="py-2 pr-3">Tài khoản</th>
                <th className="py-2 px-2 text-right">Lượt</th>
                <th className="py-2 px-2">IP gần nhất</th>
                <th className="py-2 pl-3">Lần gần nhất</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data && data.topUsers.length > 0 ? (
                data.topUsers.map((row) => (
                  <tr key={row.userEmail} className="hover:bg-slate-50">
                    <td className="py-2 pr-3">
                      <div className="font-medium text-slate-800">{row.userName}</div>
                      <div className="text-xs text-slate-400">{row.userEmail}</div>
                    </td>
                    <td className="py-2 px-2 text-right font-semibold text-slate-900">
                      {row.count}
                    </td>
                    <td className="py-2 px-2 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {row.lastIp}
                    </td>
                    <td className="py-2 pl-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDateTimeVN(row.lastSeen)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-400">
                    Chưa có dữ liệu tài khoản.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-800">
            Nhật ký truy cập chi tiết
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={eventType}
              onChange={(e) => {
                setEventType(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-700"
            >
              <option value="all">Tất cả sự kiện</option>
              <option value="login">Chỉ Đăng nhập</option>
              <option value="page_view">Chỉ Truy cập trang</option>
            </select>

            <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm IP, email, đường dẫn..."
                  className="pl-8 pr-3 py-1.5 text-sm border border-slate-300 rounded-lg w-56"
                />
              </div>
              <button
                type="submit"
                className="px-3 py-1.5 text-sm font-medium bg-primary-600 text-white rounded-lg hover:bg-primary-700 cursor-pointer"
              >
                Lọc
              </button>
            </form>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600 uppercase">
              <tr>
                <th className="py-2.5 px-4">Thời gian</th>
                <th className="py-2.5 px-3">Địa chỉ IP</th>
                <th className="py-2.5 px-3">Sự kiện</th>
                <th className="py-2.5 px-3">Tài khoản</th>
                <th className="py-2.5 px-3">Đường dẫn</th>
                <th className="py-2.5 px-4">Thiết bị</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data && data.logs.length > 0 ? (
                data.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateTimeVN(log.createdAt)}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-800 whitespace-nowrap">
                      {log.ipAddress}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {log.eventType === "login" ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                          Đăng nhập
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                          Truy cập
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="text-slate-800 text-xs font-medium">
                        {log.userName || "-"}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {log.userEmail || "-"}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-600 max-w-[220px] truncate">
                      {log.path}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                      {parseDeviceLabel(log.userAgent)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    {loading ? "Đang tải nhật ký..." : "Không có bản ghi truy cập phù hợp."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.pagination.total > 0 && (
          <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              Tổng: <strong>{data.pagination.total.toLocaleString("vi-VN")}</strong> bản ghi — Trang{" "}
              <strong>{data.pagination.page}</strong>/{data.pagination.totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Trước
              </button>
              <button
                type="button"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Sau <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
