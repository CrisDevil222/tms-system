"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Globe,
  HelpCircle,
  LogIn,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Unlock,
  UserX,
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
  failedLogins: number;
  unresolvedFailedLogins: number;
  accidentalFailedLogins: number;
  illegalFailedLogins: number;
  activeBlockedCount: number;
  todayFailedLogins: number;
  todayUnresolvedFailedLogins: number;
  guestVisits: number;
  todayGuestVisits: number;
  days: number;
}

interface ActiveBlockRow {
  id: number;
  ipAddress: string;
  reason: string | null;
  blockedBy: string | null;
  sourceLogId: number | null;
  blockedUntil: string;
  remainingMinutes: number;
}

interface DailyPoint {
  date: string;
  label: string;
  visits: number;
  uniqueIps: number;
  logins: number;
  failed: number;
  guests: number;
}

interface TopIpRow {
  ipAddress: string;
  count: number;
  logins: number;
  failed: number;
  unresolvedFailed: number;
  guests: number;
  isExternalOnly: boolean;
  lastSeen: string;
  users: string[];
  blockedUntil: string | null;
  remainingBlockMinutes: number;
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
  reviewStatus: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  reviewNote: string | null;
  blockedUntil: string | null;
  remainingBlockMinutes: number;
  createdAt: string;
}

interface ApiPayload {
  isAdmin: boolean;
  activeBlocks: ActiveBlockRow[];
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

const ROUTE_LABELS: Record<string, string> = {
  "/": "Tổng quan",
  "/login": "Trang đăng nhập",
  "/quen-mat-khau": "Quên mật khẩu",
  "/reset-mat-khau": "Đặt lại mật khẩu",
  "/lo-hang": "Lô hàng",
  "/dieu-xe": "Điều xe",
  "/ghep-xe-tai-xe": "Ghép Xe - Tài xế",
  "/quan-ly-cont": "Quản lý CONT",
  "/khach-hang": "Khách hàng",
  "/xe": "Danh sách phương tiện",
  "/ro-mooc": "Rơ-mooc",
  "/tai-xe": "Tài xế",
  "/cang-depot": "Cảng/Depot",
  "/tuyen-duong": "Tuyến đường",
  "/dai-ly": "Hãng tàu",
  "/nha-thau": "Nhà thầu",
  "/hang-hoa": "Hàng hóa",
  "/cau-hinh": "Cấu hình",
  "/giam-sat-truy-cap": "Giám sát truy cập",
  "/templates": "Mẫu đơn phiếu",
};

function getFriendlyPath(path: string): string {
  return ROUTE_LABELS[path] || path;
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
    });
  } catch {
    return iso;
  }
}

function formatTimeVN(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

function parseDeviceLabel(ua: string | null): string {
  if (!ua) return "Không rõ";
  const browser = ua.includes("Edg/")
    ? "Edge"
    : ua.includes("Chrome/")
    ? "Chrome"
    : ua.includes("Firefox/")
    ? "Firefox"
    : ua.includes("Safari/")
    ? "Safari"
    : "Khác";
  const os = ua.includes("Android")
    ? "Điện thoại Android"
    : ua.includes("iPhone")
    ? "iPhone"
    : ua.includes("iPad")
    ? "iPad"
    : ua.includes("Windows")
    ? "Máy tính Windows"
    : ua.includes("Mac OS")
    ? "Máy Mac"
    : ua.includes("Linux")
    ? "Linux"
    : "Khác";
  return `${os} · ${browser}`;
}

const BOT_UA_PATTERN =
  /HeadlessChrome|vercel-screenshot|bot|crawler|spider|slurp|lighthouse|uptimerobot|pingdom|prerender|phantomjs|puppeteer|playwright/i;

function isBotUserAgent(ua?: string | null): boolean {
  return Boolean(ua && BOT_UA_PATTERN.test(ua));
}

function isBlockableIpClient(ip?: string | null): boolean {
  return Boolean(ip && ip.trim() && ip.trim().toLowerCase() !== "unknown");
}

function renderEventBadge(log: AccessLogRow) {
  if (log.eventType === "login_failed") {
    if (log.reviewStatus === "accidental") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
          <Check className="w-3 h-3" />
          Đăng nhập nhầm
        </span>
      );
    }
    if (log.reviewStatus === "illegal") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-600 text-white border border-rose-700">
          <Ban className="w-3 h-3" />
          Bất hợp pháp
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-100 text-red-700 border border-red-200">
        Đăng nhập sai
      </span>
    );
  }
  if (log.eventType === "login") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
        Đăng nhập OK
      </span>
    );
  }
  if (isBotUserAgent(log.userAgent)) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
        Bot / Tự động
      </span>
    );
  }
  if (!log.userEmail) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
        Người ngoài
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-100 text-blue-700">
      Xem trang
    </span>
  );
}

export default function GiamSatTruyCapPage() {
  const [days, setDays] = useState<number>(7);
  const [eventType, setEventType] = useState<string>("all");
  const [searchInput, setSearchInput] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [data, setData] = useState<ApiPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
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
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Đã xảy ra lỗi khi tải dữ liệu.");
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

  const handleReviewAction = async (
    payload: {
      logId?: number;
      ipAddress?: string;
      action: "illegal_block" | "accidental_allow" | "unblock";
    },
    key: string
  ) => {
    setBusyKey(key);
    setNotice(null);
    try {
      const res = await fetch("/api/access-logs/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || "Không thể xử lý cảnh báo.");
      }
      setNotice({
        type: "success",
        text: json?.message || "Đã cập nhật trạng thái cảnh báo.",
      });
      await fetchData();
    } catch (e: unknown) {
      setNotice({
        type: "error",
        text: e instanceof Error ? e.message : "Đã xảy ra lỗi khi xử lý.",
      });
    } finally {
      setBusyKey(null);
    }
  };

  if (forbidden) {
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
            Trang Giám sát truy cập chỉ dành cho Admin và các tài khoản được cấp quyền.
          </p>
        </div>
      </div>
    );
  }

  const s = data?.summary;
  const isAdmin = Boolean(data?.isAdmin);
  const activeBlocks = data?.activeBlocks ?? [];
  const unresolvedCount = s?.unresolvedFailedLogins ?? 0;
  const hasAlert = unresolvedCount > 0 || activeBlocks.length > 0;
  const allReviewedAccidental =
    !hasAlert &&
    (s?.failedLogins ?? 0) > 0 &&
    (s?.accidentalFailedLogins ?? 0) > 0;
  const hasGuests = (s?.guestVisits ?? 0) > 0;

  return (
    <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-5 max-w-[1440px] mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Activity className="w-5 h-5 sm:w-6 sm:h-6 text-primary-600 shrink-0" />
            <span>Giám sát truy cập</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Theo dõi lượt truy cập, địa chỉ IP và xử lý cảnh báo đăng nhập bất thường.
          </p>
        </div>

        {/* Mobile-friendly scrollable range pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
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
              className={`px-3 py-2 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium border whitespace-nowrap transition cursor-pointer shrink-0 ${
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
            className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${loading ? "animate-spin" : ""}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* Action Feedback Notice */}
      {notice && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3 ${
            notice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === "success" ? (
              <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            )}
            <span className="font-medium">{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-xs font-semibold opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Plain-language Smart Status Summary Banner */}
      {s && (
        <div
          className={`rounded-2xl border p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3 ${
            hasAlert
              ? "bg-red-50 border-red-200 text-red-900"
              : hasGuests
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}
        >
          <div className="shrink-0">
            {hasAlert ? (
              <AlertTriangle className="w-6 h-6 text-red-600" />
            ) : hasGuests ? (
              <Eye className="w-6 h-6 text-amber-600" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            )}
          </div>
          <div className="flex-1 text-xs sm:text-sm leading-relaxed">
            {hasAlert ? (
              <>
                <strong className="font-bold">Cần chú ý:</strong> Trong {days} ngày qua có{" "}
                <strong>{unresolvedCount} cảnh báo đăng nhập sai chưa xử lý</strong> (riêng hôm nay:{" "}
                <strong>{s.todayUnresolvedFailedLogins}</strong>)
                {activeBlocks.length > 0 && (
                  <>
                    {" "}và <strong>{activeBlocks.length} IP đang bị tạm khóa 30 phút</strong>
                  </>
                )}
                . Bấm{" "}
                <button
                  type="button"
                  onClick={() => {
                    setEventType(unresolvedCount > 0 ? "pending_failed" : "login_failed");
                    setPage(1);
                  }}
                  className="underline font-semibold cursor-pointer"
                >
                  {unresolvedCount > 0 ? "xem các cảnh báo chờ xử lý" : "xem lịch sử đăng nhập sai"}
                </button>{" "}
                để chặn IP 30 phút hoặc đánh dấu đăng nhập nhầm.
              </>
            ) : allReviewedAccidental ? (
              <>
                <strong className="font-bold">Tình hình ổn định:</strong> Các lượt đăng nhập sai đã ghi nhận (
                <strong>{s.failedLogins}</strong> lượt) đều đã được Admin xác nhận là{" "}
                <strong>đăng nhập nhầm / đã xử lý</strong> và cho phép truy cập bình thường.
              </>
            ) : hasGuests ? (
              <>
                <strong className="font-bold">Tình hình ổn định:</strong> Không có cảnh báo đăng nhập sai chưa xử lý. Có{" "}
                <strong>{s.guestVisits} lượt người ngoài / chưa đăng nhập</strong> mở trang đăng nhập (hôm nay:{" "}
                <strong>{s.todayGuestVisits}</strong>).
              </>
            ) : (
              <>
                <strong className="font-bold">Hệ thống an toàn:</strong> Trong {days} ngày qua có{" "}
                <strong>{s.totalVisits} lượt truy cập</strong> từ{" "}
                <strong>{s.uniqueIps} địa chỉ mạng/IP</strong>. Chưa ghi nhận người lạ hay đăng nhập sai nào.
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 self-start sm:self-center text-xs font-semibold px-2.5 py-1.5 rounded-lg bg-white/80 hover:bg-white border border-current/15 whitespace-nowrap cursor-pointer shrink-0"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Cách đọc
            {showGuide ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}

      {/* Active Blocked IPs Card */}
      {activeBlocks.length > 0 && (
        <div className="bg-rose-50/80 border border-rose-200 rounded-2xl p-3.5 sm:p-4 space-y-2.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-semibold text-rose-900 flex items-center gap-2">
              <Ban className="w-4 h-4 text-rose-600 shrink-0" />
              <span>IP đang bị tạm khóa đăng nhập ({activeBlocks.length})</span>
            </h2>
            <span className="text-[11px] font-medium text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
              Tự mở sau 30 phút
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {activeBlocks.map((b) => {
              const key = `unblock-${b.ipAddress}`;
              return (
                <div
                  key={b.id}
                  className="bg-white border border-rose-200 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-slate-900 text-[13px]">
                        {b.ipAddress}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-700">
                        Còn {b.remainingMinutes} phút
                      </span>
                    </div>
                    <div className="text-slate-600">
                      Mở lại lúc <strong>{formatTimeVN(b.blockedUntil)}</strong>
                      {b.blockedBy && <> · bởi <strong>{b.blockedBy}</strong></>}
                    </div>
                    {b.reason && (
                      <div className="text-[11px] text-slate-500 truncate">{b.reason}</div>
                    )}
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      disabled={busyKey === key}
                      onClick={() =>
                        handleReviewAction(
                          { ipAddress: b.ipAddress, action: "unblock" },
                          key
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 whitespace-nowrap cursor-pointer shrink-0"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      {busyKey === key ? "Đang gỡ..." : "Gỡ chặn"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Beginner Friendly Legend */}
      {showGuide && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 text-xs sm:text-sm text-slate-700 space-y-2 shadow-sm">
          <div className="flex items-start gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
            <p><strong>Đăng nhập OK:</strong> Nhân viên/admin gõ đúng email và mật khẩu vào phần mềm.</p>
          </div>
          <div className="flex items-start gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
            <p><strong>Người ngoài:</strong> Có ai đó mở link web (ví dụ trang đăng nhập) nhưng chưa đăng nhập. 1–2 lần là bình thường; tăng đột biến thì nên chú ý.</p>
          </div>
          <div className="flex items-start gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
            <p><strong>Đăng nhập sai / Bất hợp pháp:</strong> Admin có thể bấm <strong>Chặn IP 30p</strong> để tạm khóa mọi lượt đăng nhập từ địa chỉ mạng đó trong 30 phút, hoặc bấm <strong>Đăng nhập nhầm</strong> nếu đó là nhân viên gõ nhầm để cho phép truy cập bình thường.</p>
          </div>
          <div className="flex items-start gap-2">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
            <p><strong>Địa chỉ IP:</strong> Giống như &ldquo;số nhà mạng&rdquo; của điện thoại/máy tính. Nhân viên đổi từ Wifi công ty sang 4G sẽ hiện thành 2 IP khác nhau.</p>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* KPI Cards - Mobile 2-col, Desktop 5-col */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs sm:text-sm mb-1">
            <span>Tổng truy cập</span>
            <Activity className="w-4 h-4 text-blue-600 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">
            {s ? s.totalVisits.toLocaleString("vi-VN") : "—"}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 mt-1">
            Hôm nay: <strong className="text-blue-600">{s ? s.todayVisits : "—"}</strong>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs sm:text-sm mb-1">
            <span>IP khác nhau</span>
            <Globe className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">
            {s ? s.uniqueIps.toLocaleString("vi-VN") : "—"}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 mt-1">Mạng / thiết bị</div>
        </div>

        <div
          onClick={() => {
            setEventType("guest");
            setPage(1);
          }}
          className="bg-white rounded-xl border border-amber-200/80 p-3.5 sm:p-4 shadow-sm cursor-pointer hover:bg-amber-50/40 transition"
        >
          <div className="flex items-center justify-between text-amber-700 text-xs sm:text-sm mb-1">
            <span>Người ngoài</span>
            <UserX className="w-4 h-4 text-amber-600 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-amber-700">
            {s ? s.guestVisits.toLocaleString("vi-VN") : "—"}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 mt-1">Chưa đăng nhập</div>
        </div>

        <div
          onClick={() => {
            setEventType("login");
            setPage(1);
          }}
          className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 shadow-sm cursor-pointer hover:bg-slate-50 transition"
        >
          <div className="flex items-center justify-between text-slate-500 text-xs sm:text-sm mb-1">
            <span>Đăng nhập OK</span>
            <LogIn className="w-4 h-4 text-emerald-600 shrink-0" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900">
            {s ? s.totalLogins.toLocaleString("vi-VN") : "—"}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 mt-1">
            {s ? s.uniqueUsers : "—"} tài khoản
          </div>
        </div>

        <div
          onClick={() => {
            setEventType(unresolvedCount > 0 ? "pending_failed" : "login_failed");
            setPage(1);
          }}
          className={`col-span-2 lg:col-span-1 rounded-xl border p-3.5 sm:p-4 shadow-sm cursor-pointer transition ${
            unresolvedCount > 0
              ? "bg-red-50 border-red-300 hover:bg-red-100/70"
              : "bg-white border-slate-200 hover:bg-slate-50"
          }`}
        >
          <div className={`flex items-center justify-between text-xs sm:text-sm mb-1 ${unresolvedCount > 0 ? "text-red-700 font-medium" : "text-slate-500"}`}>
            <span>Cảnh báo chờ xử lý</span>
            <AlertTriangle className={`w-4 h-4 shrink-0 ${unresolvedCount > 0 ? "text-red-600" : "text-slate-400"}`} />
          </div>
          <div className={`text-xl sm:text-2xl font-bold ${unresolvedCount > 0 ? "text-red-700" : "text-slate-900"}`}>
            {s ? s.unresolvedFailedLogins.toLocaleString("vi-VN") : "—"}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 mt-1">
            Tổng sai: <strong>{s ? s.failedLogins : "—"}</strong>
            {s && s.accidentalFailedLogins > 0 && (
              <> · Nhầm: <strong className="text-emerald-700">{s.accidentalFailedLogins}</strong></>
            )}
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 shadow-sm">
        <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-3">
          Biểu đồ truy cập theo ngày
        </h2>
        <div className="h-52 sm:h-64 w-full">
          {data && data.dailySeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailySeries} margin={{ top: 4, right: 6, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="visits" name="Tổng truy cập" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="guests" name="Người ngoài" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Bar dataKey="failed" name="ĐN sai" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-slate-400">
              {loading ? "Đang tải biểu đồ..." : "Chưa có dữ liệu truy cập."}
            </div>
          )}
        </div>
      </div>

      {/* Top IPs & Top Users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top IPs */}
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 shadow-sm">
          <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-3">
            Các mạng / IP truy cập nhiều nhất
          </h2>

          {/* Mobile cards */}
          <div className="space-y-2.5 md:hidden">
            {data && data.topIps.length > 0 ? (
              data.topIps.map((row) => {
                const isBlocked = Boolean(row.blockedUntil);
                const key = `top-unblock-${row.ipAddress}`;
                return (
                  <div
                    key={row.ipAddress}
                    className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                      isBlocked
                        ? "bg-rose-50/80 border-rose-300"
                        : row.unresolvedFailed > 0
                        ? "bg-red-50/60 border-red-200"
                        : row.isExternalOnly
                        ? "bg-amber-50/50 border-amber-200"
                        : "bg-slate-50/60 border-slate-200"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-mono font-semibold text-slate-900 text-[13px]">
                        {row.ipAddress}
                      </span>
                      {isBlocked ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-600 text-white font-semibold">
                          <Ban className="w-3 h-3" />
                          Chặn còn {row.remainingBlockMinutes}p
                        </span>
                      ) : row.unresolvedFailed > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">
                          {row.unresolvedFailed} chờ xử lý
                        </span>
                      ) : row.isExternalOnly ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                          Người ngoài
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-medium">
                          Nội bộ
                        </span>
                      )}
                    </div>
                    <div className="text-slate-600 flex items-center justify-between">
                      <span><strong>{row.count}</strong> lượt · <strong>{row.logins}</strong> đăng nhập</span>
                      <span className="text-[11px] text-slate-400">{formatDateTimeVN(row.lastSeen)}</span>
                    </div>
                    {row.users.length > 0 && (
                      <div className="text-[11px] text-slate-500 truncate">
                        Tài khoản: {row.users.join(", ")}
                      </div>
                    )}
                    {isAdmin && isBlocked && (
                      <div className="pt-1">
                        <button
                          type="button"
                          disabled={busyKey === key}
                          onClick={() =>
                            handleReviewAction(
                              { ipAddress: row.ipAddress, action: "unblock" },
                              key
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                        >
                          <Unlock className="w-3 h-3" />
                          {busyKey === key ? "Đang gỡ..." : "Gỡ chặn"}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="py-6 text-center text-sm text-slate-400">Chưa có dữ liệu IP.</div>
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2 pr-3">Địa chỉ IP</th>
                  <th className="py-2 px-2">Phân loại</th>
                  <th className="py-2 px-2 text-right">Lượt</th>
                  <th className="py-2 px-2 text-right">ĐN sai</th>
                  <th className="py-2 pl-3">Lần gần nhất</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data && data.topIps.length > 0 ? (
                  data.topIps.map((row) => {
                    const isBlocked = Boolean(row.blockedUntil);
                    const key = `top-desk-unblock-${row.ipAddress}`;
                    return (
                      <tr
                        key={row.ipAddress}
                        className={
                          isBlocked
                            ? "bg-rose-50/60"
                            : row.unresolvedFailed > 0
                            ? "bg-red-50/40"
                            : "hover:bg-slate-50"
                        }
                      >
                        <td className="py-2 pr-3 font-mono text-xs text-slate-800">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span>{row.ipAddress}</span>
                            {isBlocked && (
                              <span className="font-sans px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-semibold">
                                Chặn {row.remainingBlockMinutes}p
                              </span>
                            )}
                          </div>
                          {row.users.length > 0 && (
                            <div className="text-[11px] font-sans text-slate-400 truncate max-w-[200px]">
                              {row.users.join(", ")}
                            </div>
                          )}
                        </td>
                        <td className="py-2 px-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {row.isExternalOnly ? (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-100 text-amber-800">
                                Người ngoài
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-100 text-emerald-800">
                                Nội bộ
                              </span>
                            )}
                            {isAdmin && isBlocked && (
                              <button
                                type="button"
                                disabled={busyKey === key}
                                onClick={() =>
                                  handleReviewAction(
                                    { ipAddress: row.ipAddress, action: "unblock" },
                                    key
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                              >
                                <Unlock className="w-2.5 h-2.5" />
                                Gỡ
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-2 text-right font-semibold text-slate-900">{row.count}</td>
                        <td className={`py-2 px-2 text-right font-semibold ${row.unresolvedFailed > 0 ? "text-red-600" : row.failed > 0 ? "text-slate-600" : "text-slate-400"}`}>
                          {row.failed}
                        </td>
                        <td className="py-2 pl-3 text-xs text-slate-500 whitespace-nowrap">
                          {formatDateTimeVN(row.lastSeen)}
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400">Chưa có dữ liệu IP.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top Users */}
        <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 shadow-sm">
          <h2 className="text-sm sm:text-base font-semibold text-slate-800 mb-3">
            Tài khoản nội bộ hoạt động nhiều nhất
          </h2>

          {/* Mobile cards */}
          <div className="space-y-2.5 md:hidden">
            {data && data.topUsers.length > 0 ? (
              data.topUsers.map((row) => (
                <div key={row.userEmail} className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">{row.userName}</span>
                    <span className="font-bold text-primary-700">{row.count} lượt</span>
                  </div>
                  <div className="text-slate-500 truncate">{row.userEmail}</div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5">
                    <span className="font-mono">{row.lastIp}</span>
                    <span>{formatDateTimeVN(row.lastSeen)}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-sm text-slate-400">Chưa có dữ liệu tài khoản.</div>
            )}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto">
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
                      <td className="py-2 px-2 text-right font-semibold text-slate-900">{row.count}</td>
                      <td className="py-2 px-2 font-mono text-xs text-slate-600 whitespace-nowrap">{row.lastIp}</td>
                      <td className="py-2 pl-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTimeVN(row.lastSeen)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-slate-400">Chưa có dữ liệu tài khoản.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Detailed Logs */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-3.5 sm:p-4 border-b border-slate-200 space-y-3">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <h2 className="text-sm sm:text-base font-semibold text-slate-800">
              Nhật ký chi tiết
            </h2>
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 w-full md:w-auto">
              <div className="relative flex-1 md:flex-none">
                <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm IP, email, trang..."
                  className="pl-8 pr-3 py-2 sm:py-1.5 text-sm border border-slate-300 rounded-lg w-full md:w-56"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 sm:py-1.5 text-sm font-medium bg-primary-600 text-white rounded-lg hover:bg-primary-700 cursor-pointer shrink-0"
              >
                Lọc
              </button>
            </form>
          </div>

          {/* Touch-friendly filter pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            {[
              { id: "all", label: "Tất cả" },
              {
                id: "pending_failed",
                label:
                  unresolvedCount > 0
                    ? `Chờ xử lý (${unresolvedCount})`
                    : "Chờ xử lý",
              },
              { id: "login_failed", label: "Đăng nhập sai" },
              { id: "guest", label: "Người ngoài" },
              { id: "login", label: "Đăng nhập OK" },
              { id: "page_view", label: "Xem trang" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setEventType(f.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition cursor-pointer shrink-0 ${
                  eventType === f.id
                    ? f.id === "login_failed" || f.id === "pending_failed"
                      ? "bg-red-600 text-white border-red-600"
                      : "bg-slate-900 text-white border-slate-900"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile log cards */}
        <div className="divide-y divide-slate-100 md:hidden">
          {data && data.logs.length > 0 ? (
            data.logs.map((log) => {
              const isFailed = log.eventType === "login_failed";
              const isBlocked = Boolean(log.blockedUntil);
              const canBlock = isBlockableIpClient(log.ipAddress);
              const blockKey = `m-block-${log.id}`;
              const allowKey = `m-allow-${log.id}`;
              const rowBg = isFailed
                ? log.reviewStatus === "accidental"
                  ? "bg-emerald-50/40"
                  : log.reviewStatus === "illegal"
                  ? "bg-rose-50/70"
                  : "bg-red-50/50"
                : "";

              return (
                <div key={log.id} className={`p-3.5 space-y-2 text-xs ${rowBg}`}>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {renderEventBadge(log)}
                      {isFailed && isBlocked && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-800 border border-rose-200">
                          Đang chặn {log.remainingBlockMinutes}p
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">{formatDateTimeVN(log.createdAt)}</span>
                  </div>
                  <div className="font-medium text-slate-900">
                    {log.userName || "Khách chưa đăng nhập"}
                    {log.userEmail && (
                      <span className="block text-[11px] font-normal text-slate-500">
                        {log.userEmail}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-500">
                    <span className="font-mono text-slate-700">IP: {log.ipAddress}</span>
                    <span>Trang: <strong className="text-slate-700">{getFriendlyPath(log.path)}</strong></span>
                  </div>
                  <div className="text-[11px] text-slate-400">{parseDeviceLabel(log.userAgent)}</div>

                  {isFailed && (log.reviewedBy || log.reviewNote) && (
                    <div className="text-[11px] text-slate-600 bg-white/80 rounded-lg px-2.5 py-1.5 border border-slate-200/80">
                      {log.reviewedBy && (
                        <div>
                          Đã xử lý bởi <strong>{log.reviewedBy}</strong>
                          {log.reviewedAt && <> · {formatDateTimeVN(log.reviewedAt)}</>}
                        </div>
                      )}
                      {log.reviewNote && (
                        <div className="text-slate-500">{log.reviewNote}</div>
                      )}
                    </div>
                  )}

                  {isAdmin && isFailed && (
                    <div className="flex items-center gap-2 pt-1">
                      {(!isBlocked || log.reviewStatus !== "illegal") && (
                        <button
                          type="button"
                          disabled={!canBlock || busyKey === blockKey || busyKey === allowKey}
                          title={!canBlock ? "Không thể chặn IP không xác định" : "Đánh dấu bất hợp pháp & chặn IP 30 phút"}
                          onClick={() =>
                            handleReviewAction(
                              { logId: log.id, ipAddress: log.ipAddress, action: "illegal_block" },
                              blockKey
                            )
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          {busyKey === blockKey ? "Đang chặn..." : "Chặn IP 30p"}
                        </button>
                      )}
                      {(log.reviewStatus !== "accidental" || isBlocked) && (
                        <button
                          type="button"
                          disabled={busyKey === blockKey || busyKey === allowKey}
                          onClick={() =>
                            handleReviewAction(
                              { logId: log.id, ipAddress: log.ipAddress, action: "accidental_allow" },
                              allowKey
                            )
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-semibold bg-white text-emerald-700 border border-emerald-300 hover:bg-emerald-50 disabled:opacity-50 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          {busyKey === allowKey ? "Đang lưu..." : "Đăng nhập nhầm"}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="py-8 text-center text-sm text-slate-400">
              {loading ? "Đang tải nhật ký..." : "Không có bản ghi truy cập phù hợp."}
            </div>
          )}
        </div>

        {/* Desktop log table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-600 uppercase">
              <tr>
                <th className="py-2.5 px-4">Thời gian</th>
                <th className="py-2.5 px-3">Địa chỉ IP</th>
                <th className="py-2.5 px-3">Trạng thái</th>
                <th className="py-2.5 px-3">Ai truy cập</th>
                <th className="py-2.5 px-3">Trang mở</th>
                <th className="py-2.5 px-3">Thiết bị</th>
                <th className="py-2.5 px-4">Xử lý cảnh báo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data && data.logs.length > 0 ? (
                data.logs.map((log) => {
                  const isFailed = log.eventType === "login_failed";
                  const isBlocked = Boolean(log.blockedUntil);
                  const canBlock = isBlockableIpClient(log.ipAddress);
                  const blockKey = `d-block-${log.id}`;
                  const allowKey = `d-allow-${log.id}`;
                  const rowClass = isFailed
                    ? log.reviewStatus === "accidental"
                      ? "bg-emerald-50/40"
                      : log.reviewStatus === "illegal"
                      ? "bg-rose-50/60"
                      : "bg-red-50/50"
                    : "hover:bg-slate-50";

                  return (
                    <tr key={log.id} className={rowClass}>
                      <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTimeVN(log.createdAt)}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs text-slate-800 whitespace-nowrap">
                        <div>{log.ipAddress}</div>
                        {isFailed && isBlocked && (
                          <div className="font-sans text-[10px] font-semibold text-rose-700 mt-0.5">
                            Đang chặn ({log.remainingBlockMinutes}p)
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{renderEventBadge(log)}</td>
                      <td className="py-2.5 px-3">
                        <div className="text-slate-800 text-xs font-medium">
                          {log.userName || "Khách chưa đăng nhập"}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {log.userEmail || "Không có tài khoản"}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-700">
                        {getFriendlyPath(log.path)}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-500 whitespace-nowrap">
                        {parseDeviceLabel(log.userAgent)}
                      </td>
                      <td className="py-2.5 px-4 align-middle">
                        {isFailed ? (
                          <div className="space-y-1.5 min-w-[210px]">
                            {isAdmin && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {(!isBlocked || log.reviewStatus !== "illegal") && (
                                  <button
                                    type="button"
                                    disabled={!canBlock || busyKey === blockKey || busyKey === allowKey}
                                    title={!canBlock ? "Không thể chặn IP không xác định" : "Đánh dấu bất hợp pháp & chặn IP 30 phút"}
                                    onClick={() =>
                                      handleReviewAction(
                                        { logId: log.id, ipAddress: log.ipAddress, action: "illegal_block" },
                                        blockKey
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                  >
                                    <Ban className="w-3 h-3" />
                                    {busyKey === blockKey ? "Đang chặn..." : "Chặn IP 30p"}
                                  </button>
                                )}
                                {(log.reviewStatus !== "accidental" || isBlocked) && (
                                  <button
                                    type="button"
                                    disabled={busyKey === blockKey || busyKey === allowKey}
                                    onClick={() =>
                                      handleReviewAction(
                                        { logId: log.id, ipAddress: log.ipAddress, action: "accidental_allow" },
                                        allowKey
                                      )
                                    }
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white text-emerald-700 border border-emerald-300 hover:bg-emerald-50 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                                  >
                                    <Check className="w-3 h-3" />
                                    {busyKey === allowKey ? "Đang lưu..." : "Đăng nhập nhầm"}
                                  </button>
                                )}
                              </div>
                            )}
                            {log.reviewedBy ? (
                              <div className="text-[10px] text-slate-500">
                                {log.reviewedBy}
                                {log.reviewedAt && <> · {formatDateTimeVN(log.reviewedAt)}</>}
                              </div>
                            ) : log.reviewNote ? (
                              <div className="text-[10px] text-slate-500 max-w-[230px] truncate" title={log.reviewNote}>
                                {log.reviewNote}
                              </div>
                            ) : !isAdmin ? (
                              <span className="text-[11px] text-slate-400">Chờ Admin xử lý</span>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    {loading ? "Đang tải nhật ký..." : "Không có bản ghi truy cập phù hợp."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.pagination.total > 0 && (
          <div className="px-3.5 sm:px-4 py-3 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              <strong>{data.pagination.total.toLocaleString("vi-VN")}</strong> bản ghi · Trang{" "}
              <strong>{data.pagination.page}</strong>/{data.pagination.totalPages}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Trước
              </button>
              <button
                type="button"
                disabled={page >= data.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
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
