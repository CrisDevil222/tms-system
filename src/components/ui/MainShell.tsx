"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { Menu, Search, Smartphone } from "lucide-react";
import clsx from "clsx";
import Sidebar from "@/components/ui/Sidebar";
import { useDevice } from "@/hooks/useDevice";

const ROUTE_TITLES: Array<{ match: string; title: string }> = [
  { match: "/lo-hang", title: "Lô hàng" },
  { match: "/dieu-xe", title: "Điều xe" },
  { match: "/ghep-xe-tai-xe", title: "Ghép Xe - Tài xế" },
  { match: "/quan-ly-cont", title: "Quản lý CONT" },
  { match: "/khach-hang", title: "Khách hàng" },
  { match: "/xe", title: "Phương tiện" },
  { match: "/ro-mooc", title: "Rơ-mooc" },
  { match: "/tai-xe", title: "Tài xế" },
  { match: "/cang-depot", title: "Cảng/Depot" },
  { match: "/tuyen-duong", title: "Tuyến đường" },
  { match: "/dai-ly", title: "Hãng tàu" },
  { match: "/nha-thau", title: "Nhà thầu" },
  { match: "/hang-hoa", title: "Hàng hóa" },
  { match: "/gia-cuoc-vo-cont", title: "Giá cước vỏ cont" },
  { match: "/ty-gia-tien-te", title: "Tỷ giá" },
  { match: "/dinh-muc-dau", title: "Định mức dầu" },
  { match: "/gia-dau", title: "Giá dầu" },
  { match: "/dau-cap-xe", title: "Dầu cấp xe" },
  { match: "/tam-ung", title: "Tạm ứng" },
  { match: "/cong-no", title: "Công nợ" },
  { match: "/thu-chi-lai-xe", title: "Thu chi lái xe" },
  { match: "/luong-lai-xe", title: "Lương lái xe" },
  { match: "/vat-tu-phu-tung", title: "Vật tư & Phụ tùng" },
  { match: "/xuat-kho", title: "Xuất kho" },
  { match: "/thay-sua-chua", title: "Thay thế sửa chữa" },
  { match: "/quan-ly-qua-han", title: "Quản lý quá hạn" },
  { match: "/bao-cao/doanh-thu-loi-nhuan", title: "BC Doanh thu" },
  { match: "/bao-cao/sua-chua", title: "BC Sửa chữa" },
  { match: "/bao-cao/cong-no", title: "BC Công nợ" },
  { match: "/bao-cao/luong-lai-xe", title: "BC Lương lái xe" },
  { match: "/templates", title: "Mẫu đơn phiếu" },
  { match: "/giam-sat-truy-cap", title: "Giám sát truy cập" },
  { match: "/cau-hinh", title: "Cấu hình" },
];

function getMobileTitle(pathname: string): string {
  if (pathname === "/") return "Tổng quan";
  const matched = ROUTE_TITLES.find(
    (r) => pathname === r.match || pathname.startsWith(r.match + "/")
  );
  return matched?.title || "PMQL Hùng Liên";
}

export default function MainShell({ children }: { children: React.ReactNode }) {
  const {
    isMobile,
    isSamsungS10Plus,
    isMobileSidebarOpen,
    openMobileSidebar,
    closeMobileSidebar,
  } = useDevice();
  const pathname = usePathname();

  // Tự động đóng menu di động khi chuyển trang
  useEffect(() => {
    closeMobileSidebar();
  }, [pathname, closeMobileSidebar]);

  // Đóng menu khi nhấn phím Escape
  useEffect(() => {
    if (!isMobileSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMobileSidebar();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileSidebarOpen, closeMobileSidebar]);

  const pageTitle = getMobileTitle(pathname);

  return (
    <div
      className={clsx(
        "h-dvh w-full flex overflow-hidden bg-slate-50",
        isMobile ? "flex-col" : "flex-row"
      )}
    >
      {isMobile && (
        <header className="shrink-0 bg-slate-900 text-white border-b border-slate-800 pt-safe px-safe z-30">
          <div className="h-12 flex items-center justify-between gap-2 px-2">
            <button
              type="button"
              onClick={openMobileSidebar}
              aria-label="Mở menu điều hướng"
              className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-100 hover:bg-slate-800 active:bg-slate-700 transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex-1 min-w-0 flex items-center justify-center gap-1.5">
              <span className="text-sm font-bold tracking-wide uppercase truncate text-white">
                {pageTitle}
              </span>
              {isSamsungS10Plus && (
                <span
                  className="hidden min-[390px]:inline-flex items-center px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-medium text-sky-300 shrink-0"
                  title="Tối ưu hiển thị theo chuẩn Samsung Galaxy S10+"
                >
                  <Smartphone className="w-2.5 h-2.5 mr-0.5" />
                  S10+
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                openMobileSidebar();
                setTimeout(() => {
                  const input = document.getElementById("sidebar-search-input");
                  if (input instanceof HTMLInputElement) input.focus();
                }, 160);
              }}
              aria-label="Tìm kiếm trong menu"
              className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 active:bg-slate-700 transition-colors shrink-0"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </header>
      )}

      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0 min-h-0 overflow-y-auto bg-slate-50 pb-safe px-safe">
        {children}
      </main>
    </div>
  );
}
