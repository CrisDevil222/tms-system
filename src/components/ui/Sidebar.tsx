"use client";
import { useState, useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wrench, LogOut, LayoutDashboard, Package, FileText, Settings, Users, Truck, UserCircle, Car, Anchor, Map, Route, Box, Droplet, DollarSign, Coins, BoxSelect, Fuel, Droplets, ChevronDown, ChevronRight, Search, PanelLeftClose, PanelLeftOpen, Activity, X, Smartphone, Monitor } from "lucide-react";
import clsx from "clsx";
import { usePermissions } from "@/hooks/usePermissions";
import { isAccessMonitorAllowedClient } from "@/lib/accessMonitorShared";
import { useDevice, type ViewModePreference } from "@/hooks/useDevice";

const MENU_DATA = [
  { items: [{ name: "Tổng quan", href: "/", icon: LayoutDashboard }] },
  {
    groupName: "Điều hành",
    icon: Route,
    items: [
      { name: "Lô hàng", href: "/lo-hang", icon: Package, maChucNang: "lo_hang" },
      { name: "Điều xe", href: "/dieu-xe", icon: Route, maChucNang: "dieu_xe" },
      { name: "Ghép Xe - Tài xế", href: "/ghep-xe-tai-xe", icon: Route, maChucNang: "dieu_xe" },
      { name: "Quản lý CONT", href: "/quan-ly-cont", icon: Box, maChucNang: "quan_ly_cont" },
    ]
  },
  {
    groupName: "Danh mục",
    icon: Users,
    items: [
      { name: "Khách hàng", href: "/khach-hang", icon: Users, maChucNang: "khach_hang" },
      { name: "Danh sách phương tiện", href: "/xe", icon: Truck, maChucNang: "xe" },
      { name: "Rơ-mooc", href: "/ro-mooc", icon: Car, maChucNang: "romooc" },
      { name: "Tài xế", href: "/tai-xe", icon: UserCircle, maChucNang: "tai_xe" },
      { name: "Cảng/Depot", href: "/cang-depot", icon: Anchor, maChucNang: "cang_depot" },
      { name: "Tuyến đường", href: "/tuyen-duong", icon: Map, maChucNang: "tuyen_duong" },
      { name: "Hãng tàu", href: "/dai-ly", icon: FileText },
      { name: "Danh sách nhà thầu", href: "/nha-thau", icon: Truck },
      { name: "Hàng hóa", href: "/hang-hoa", icon: BoxSelect, maChucNang: "hang_hoa" },
      { name: "Giá cước vỏ cont", href: "/gia-cuoc-vo-cont", icon: Coins, maChucNang: "gia_cuoc_vo_cont" },
      { name: "Tỷ giá", href: "/ty-gia-tien-te", icon: DollarSign, maChucNang: "ty_gia_tien_te" },
    ]
  },
  {
    groupName: "Nhiên liệu",
    icon: Fuel,
    items: [
      { name: "Định mức dầu", href: "/dinh-muc-dau", icon: Fuel, maChucNang: "dinh_muc_dau" },
      { name: "Giá dầu", href: "/gia-dau", icon: Droplet, maChucNang: "gia_dau" },
      { name: "Dầu cấp xe", href: "/dau-cap-xe", icon: Droplets, maChucNang: "dau_cap_xe" },
    ]
  },
  {
    groupName: "Kế toán",
    icon: DollarSign,
    items: [
      { name: "Tạm ứng", href: "/tam-ung", icon: DollarSign, maChucNang: "tam_ung" },
      { name: "Công nợ", href: "/cong-no", icon: FileText, maChucNang: "cong_no" },
      { name: "Thu chi lái xe", href: "/thu-chi-lai-xe", icon: Coins, maChucNang: "thu_chi_lai_xe" },
      { name: "Lương lái xe", href: "/luong-lai-xe", icon: FileText, maChucNang: "luong_lai_xe" },
    ]
  },
  {
    groupName: "Sửa chữa",
    icon: Wrench,
    items: [
      { name: "Vật tư & Phụ tùng", href: "/vat-tu-phu-tung", icon: Wrench, maChucNang: "vat_tu_phu_tung" },
      { name: "Xuất kho", href: "/xuat-kho", icon: Wrench, maChucNang: "xuat_kho" },
      { name: "Thay thế sửa chữa", href: "/thay-sua-chua", icon: Wrench, maChucNang: "thay_sua_chua" },
      { name: "Quản lý quá hạn", href: "/quan-ly-qua-han", icon: Wrench, maChucNang: "quan_ly_qua_han" },
    ]
  },
  {
    groupName: "Báo cáo",
    icon: FileText,
    items: [
      { name: "BC Doanh thu", href: "/bao-cao/doanh-thu-loi-nhuan", icon: FileText, maChucNang: "bao_cao_doanh_thu" },
      { name: "BC Sửa chữa", href: "/bao-cao/sua-chua", icon: FileText, maChucNang: "bao_cao_sua_chua" },
      { name: "BC Công nợ", href: "/bao-cao/cong-no", icon: FileText, maChucNang: "bao_cao_cong_no" },
      { name: "BC Lương lái xe", href: "/bao-cao/luong-lai-xe", icon: FileText, maChucNang: "bao_cao_luong" },
    ]
  },
  { items: [{ name: "Mẫu đơn phiếu", href: "/templates", icon: FileText, maChucNang: "mau_don_phieu" }] },
  { items: [{ name: "Giám sát truy cập", href: "/giam-sat-truy-cap", icon: Activity, requireMonitorAccess: true }] },
  { items: [{ name: "Cấu hình", href: "/cau-hinh", icon: Settings }] },
];

export default function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const { can, isLoading } = usePermissions();
  const {
    isMobile,
    isSamsungS10Plus,
    isMobileSidebarOpen,
    closeMobileSidebar,
    viewportWidth,
    viewportHeight,
    viewMode,
    setViewMode,
  } = useDevice();

  const [search, setSearch] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [flyoutGroup, setFlyoutGroup] = useState<{ name: string; top: number } | null>(null);
  const flyoutTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const effectiveCollapsed = !isMobile && isCollapsed;

  useEffect(() => {
    const savedCollapsed = localStorage.getItem("sidebar-collapsed");
    if (savedCollapsed === "true") {
      setIsCollapsed(true);
    }

    const saved = localStorage.getItem("sidebar-group-state");
    if (saved) {
      try {
        setExpandedGroups(JSON.parse(saved));
      } catch (e) {}
    } else {
      const newActive: Record<string, boolean> = {};
      MENU_DATA.forEach(group => {
        if (group.groupName && group.items.some(item => pathname === item.href || pathname.startsWith(item.href + "/"))) {
          newActive[group.groupName] = true;
        }
      });
      setExpandedGroups(newActive);
    }
  }, []);

  useEffect(() => {
    return () => {
      if (flyoutTimeoutRef.current) clearTimeout(flyoutTimeoutRef.current);
    };
  }, []);

  const toggleCollapse = () => {
    setFlyoutGroup(null);
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("sidebar-collapsed", String(next));
      return next;
    });
  };

  const handleExpandAndSearch = () => {
    setFlyoutGroup(null);
    setIsCollapsed(false);
    localStorage.setItem("sidebar-collapsed", "false");
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 80);
  };

  const toggleGroup = (name: string) => {
    setExpandedGroups(prev => {
      const next = { ...prev, [name]: !prev[name] };
      localStorage.setItem("sidebar-group-state", JSON.stringify(next));
      return next;
    });
  };

  const cancelCloseFlyout = () => {
    if (flyoutTimeoutRef.current) {
      clearTimeout(flyoutTimeoutRef.current);
      flyoutTimeoutRef.current = null;
    }
  };

  const scheduleCloseFlyout = () => {
    cancelCloseFlyout();
    flyoutTimeoutRef.current = setTimeout(() => {
      setFlyoutGroup(null);
    }, 120);
  };

  const openFlyout = (name: string, el: HTMLElement, itemCount: number) => {
    cancelCloseFlyout();
    const rect = el.getBoundingClientRect();
    const estimatedHeight = Math.min(420, itemCount * 36 + 52);
    const clampedTop = Math.max(12, Math.min(rect.top, window.innerHeight - estimatedHeight - 12));
    setFlyoutGroup({ name, top: clampedTop });
  };

  const isSearching = search.trim().length > 0;
  const lowerSearch = search.toLowerCase();

  const visibleGroups = MENU_DATA.map((group) => {
    const filteredItems = group.items.filter((item: any) => {
      if (item.requireMonitorAccess && !isAccessMonitorAllowedClient(session?.user?.email, (session?.user as any)?.vaiTro)) return false;
      if (item.maChucNang && !isLoading && !can(item.maChucNang, "xem")) return false;
      if (isSearching && !item.name.toLowerCase().includes(lowerSearch)) return false;
      return true;
    });
    return { ...group, filteredItems };
  }).filter((group) => group.filteredItems.length > 0);

  const activeFlyoutData =
    effectiveCollapsed && flyoutGroup
      ? visibleGroups.find((g) => g.groupName === flyoutGroup.name)
      : null;

  const viewModeOptions: Array<{ value: ViewModePreference; label: string }> = [
    { value: "auto", label: "Tự động" },
    { value: "mobile", label: "Di động" },
    { value: "desktop", label: "Máy tính" },
  ];

  // On mobile, don't mount the drawer DOM when closed to avoid blocking scroll/taps or wasting memory
  const showDrawer = isMobile && isMobileSidebarOpen;

  if (isMobile && !showDrawer) {
    return null;
  }

  return (
    <>
      {showDrawer && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px] z-40 transition-opacity"
          onClick={closeMobileSidebar}
          aria-hidden="true"
        />
      )}

      <aside
        className={clsx(
          "bg-sidebar-bg text-sidebar-text flex-shrink-0 flex flex-col border-r border-slate-800/80",
          isMobile
            ? "fixed inset-y-0 left-0 z-50 w-[min(85vw,320px)] h-dvh shadow-2xl pt-safe pb-safe pl-safe"
            : clsx(
                "transition-[width] duration-200 ease-in-out relative z-30",
                effectiveCollapsed ? "w-16" : "w-64"
              )
        )}
      >
        <div
          className={clsx(
            "flex items-center border-b border-sidebar-hover shrink-0",
            isMobile ? "h-14 justify-between px-4" : effectiveCollapsed ? "h-16 justify-center px-2" : "h-16 justify-between px-4"
          )}
        >
          {!effectiveCollapsed && (
            <div className="flex items-center gap-2 min-w-0 pl-1">
              <span className="text-lg font-bold tracking-wide text-white truncate">
                PMQL Hùng Liên
              </span>
              {isMobile && isSamsungS10Plus && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-semibold text-sky-300 shrink-0">
                  S10+
                </span>
              )}
            </div>
          )}
          {isMobile ? (
            <button
              type="button"
              onClick={closeMobileSidebar}
              aria-label="Đóng menu điều hướng"
              className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 active:bg-slate-700 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleCollapse}
              title={effectiveCollapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng để tăng không gian thao tác"}
              aria-label={effectiveCollapsed ? "Mở rộng thanh điều hướng" : "Thu gọn thanh điều hướng"}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              {effectiveCollapsed ? (
                <PanelLeftOpen className="w-5 h-5" />
              ) : (
                <PanelLeftClose className="w-5 h-5" />
              )}
            </button>
          )}
        </div>

        <div className={clsx("border-b border-sidebar-hover shrink-0", effectiveCollapsed ? "p-2 flex justify-center" : "p-3")}>
          {effectiveCollapsed ? (
            <button
              type="button"
              onClick={handleExpandAndSearch}
              title="Mở rộng & Tìm kiếm menu..."
              aria-label="Tìm kiếm menu"
              className="w-10 h-10 flex items-center justify-center rounded-lg bg-sidebar-hover/40 border border-slate-700/80 text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>
          ) : (
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="sidebar-search-input"
                ref={searchInputRef}
                type="text"
                placeholder="Tìm kiếm menu..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className={clsx(
                  "w-full pl-9 pr-3 bg-sidebar-hover/40 border border-slate-700 rounded-md text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500",
                  isMobile ? "py-2.5 text-sm" : "py-2 text-[13px]"
                )}
              />
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto py-3">
          <nav className={clsx("space-y-1", effectiveCollapsed ? "px-2" : "px-3")}>
            {visibleGroups.map((group) => {
              const { filteredItems } = group;

              if (!group.groupName) {
                return filteredItems.map(item => {
                  const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      title={item.name}
                      onClick={() => {
                        if (isMobile) closeMobileSidebar();
                      }}
                      className={clsx(
                        "flex items-center rounded-lg text-[13.5px] font-bold uppercase tracking-wider transition-colors",
                        effectiveCollapsed
                          ? "justify-center h-10 w-full px-0"
                          : isMobile
                            ? "gap-3 px-3 py-3 min-h-[44px]"
                            : "gap-3 px-3 py-2.5",
                        isActive 
                          ? "bg-primary-600 text-white shadow-sm" 
                          : "text-slate-100 hover:bg-slate-800/70 hover:text-white"
                      )}
                    >
                      <Icon className={clsx("w-[18px] h-[18px] shrink-0", isActive ? "text-white" : "text-slate-300")} />
                      {!effectiveCollapsed && <span className="truncate">{item.name}</span>}
                    </Link>
                  );
                });
              }

              const GroupIcon = group.icon;
              const isExpanded = isSearching || expandedGroups[group.groupName];
              const hasActiveChild = filteredItems.some(
                (item) => pathname === item.href || pathname.startsWith(item.href + "/")
              );

              if (effectiveCollapsed) {
                const isFlyoutOpen = flyoutGroup?.name === group.groupName;
                return (
                  <div key={group.groupName} className="pt-0.5 flex justify-center">
                    <button
                      type="button"
                      title={group.groupName}
                      aria-label={group.groupName}
                      onMouseEnter={(e) => openFlyout(group.groupName!, e.currentTarget, filteredItems.length)}
                      onMouseLeave={scheduleCloseFlyout}
                      onClick={(e) => {
                        if (isFlyoutOpen) {
                          setFlyoutGroup(null);
                        } else {
                          openFlyout(group.groupName!, e.currentTarget, filteredItems.length);
                        }
                      }}
                      className={clsx(
                        "flex items-center justify-center w-full h-10 rounded-lg transition-colors cursor-pointer",
                        hasActiveChild
                          ? "bg-slate-800 text-primary-400 ring-1 ring-primary-500/40"
                          : isFlyoutOpen
                            ? "bg-slate-800 text-white"
                            : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                      )}
                    >
                      {GroupIcon && <GroupIcon className="w-[18px] h-[18px] shrink-0" />}
                    </button>
                  </div>
                );
              }

              return (
                <div key={group.groupName} className="pt-0.5">
                  <button
                    onClick={() => toggleGroup(group.groupName!)}
                    className={clsx(
                      "flex items-center justify-between w-full px-3 rounded-lg transition-colors group",
                      isMobile ? "py-3 min-h-[44px]" : "py-2.5",
                      hasActiveChild
                        ? "bg-slate-800/80 text-white"
                        : isExpanded
                          ? "bg-slate-800/40 text-slate-100 hover:bg-slate-800/70 hover:text-white"
                          : "text-slate-100 hover:bg-slate-800/70 hover:text-white"
                    )}
                  >
                    <div className="flex items-center gap-3 text-[13.5px] font-bold uppercase tracking-wider min-w-0">
                      {GroupIcon && (
                        <GroupIcon
                          className={clsx(
                            "w-[18px] h-[18px] shrink-0 transition-colors",
                            hasActiveChild ? "text-primary-400" : "text-slate-300 group-hover:text-white"
                          )}
                        />
                      )}
                      <span className="truncate">{group.groupName}</span>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-slate-200" />
                    ) : (
                      <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 group-hover:text-slate-200" />
                    )}
                  </button>
                  
                  {isExpanded && (
                    <div className="mt-1 mb-1.5 ml-4 pl-2.5 border-l border-slate-700/80 space-y-0.5">
                      {filteredItems.map(item => {
                        const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.name}
                            href={item.href}
                            onClick={() => {
                              if (isMobile) closeMobileSidebar();
                            }}
                            className={clsx(
                              "flex items-center gap-2.5 px-2.5 rounded-md leading-snug normal-case tracking-normal transition-colors",
                              isMobile ? "py-2.5 min-h-[40px] text-[13.5px]" : "py-1.5 text-[12.5px]",
                              isActive 
                                ? "bg-primary-600/20 text-primary-300 font-medium" 
                                : "text-slate-300/90 font-normal hover:text-white hover:bg-slate-800/50"
                            )}
                          >
                            <Icon className={clsx("shrink-0", isMobile ? "w-4 h-4" : "w-3.5 h-3.5", isActive ? "text-primary-400" : "text-slate-400")} />
                            <span className="truncate">{item.name}</span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        <div className={clsx("border-t border-sidebar-hover shrink-0", effectiveCollapsed ? "p-2 flex flex-col items-center gap-2" : "p-3.5 space-y-2.5")}>
          {effectiveCollapsed ? (
            <>
              <button
                type="button"
                onClick={() => setViewMode("mobile")}
                title="Chuyển sang giao diện Di động (chuẩn Samsung Galaxy S10+)"
                aria-label="Chuyển sang giao diện Di động"
                className="flex items-center justify-center w-10 h-10 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Smartphone className="w-4 h-4" />
              </button>
              <div
                title={`${session?.user?.name || ""} (${session?.user?.email || ""})`}
                className="w-9 h-9 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold shrink-0 cursor-default"
              >
                {session?.user?.name?.charAt(0) || "U"}
              </div>
              <button
                type="button"
                onClick={() => signOut()}
                title="Đăng xuất"
                aria-label="Đăng xuất"
                className="flex items-center justify-center w-10 h-10 rounded-lg text-slate-300 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </>
          ) : (
            <>
              {/* Bộ chuyển đổi chế độ hiển thị thiết bị */}
              <div className="rounded-lg bg-slate-800/50 border border-slate-700/70 p-1.5">
                <div className="flex items-center justify-between text-[10.5px] text-slate-400 px-1 mb-1">
                  <span className="inline-flex items-center gap-1">
                    {isMobile ? (
                      <Smartphone className="w-3 h-3 text-sky-400" />
                    ) : (
                      <Monitor className="w-3 h-3 text-slate-400" />
                    )}
                    <span>
                      {isMobile ? (isSamsungS10Plus ? "Di động • S10+" : "Di động") : "Máy tính"}
                    </span>
                  </span>
                  <span className="tabular-nums">{viewportWidth}×{viewportHeight}</span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {viewModeOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setViewMode(opt.value)}
                      className={clsx(
                        "py-1 rounded text-[11px] font-medium transition-colors cursor-pointer",
                        viewMode === opt.value
                          ? "bg-primary-600 text-white"
                          : "text-slate-300 hover:bg-slate-700/70 hover:text-white"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-sidebar-hover/50">
                <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold shrink-0">
                  {session?.user?.name?.charAt(0) || "U"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {session?.user?.name}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {session?.user?.email}
                  </p>
                </div>
              </div>
              <button
                onClick={() => signOut()}
                className={clsx(
                  "flex items-center gap-3 px-3 w-full rounded-lg text-sm font-medium text-slate-300 hover:bg-red-500/10 hover:text-red-400 transition-colors cursor-pointer",
                  isMobile ? "py-3 min-h-[44px]" : "py-2.5"
                )}
              >
                <LogOut className="w-5 h-5" />
                Đăng xuất
              </button>
            </>
          )}
        </div>
      </aside>

      {effectiveCollapsed && flyoutGroup && activeFlyoutData && (
        <div
          style={{ top: `${flyoutGroup.top}px` }}
          onMouseEnter={cancelCloseFlyout}
          onMouseLeave={scheduleCloseFlyout}
          className="fixed left-[68px] z-50 w-56 max-h-[75vh] overflow-y-auto rounded-xl bg-slate-900 border border-slate-700/90 shadow-2xl py-2"
        >
          <div className="px-3.5 py-1.5 border-b border-slate-800 text-[12.5px] font-bold uppercase tracking-wider text-white">
            {activeFlyoutData.groupName}
          </div>
          <div className="mt-1 px-1.5 space-y-0.5">
            {activeFlyoutData.filteredItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setFlyoutGroup(null)}
                  className={clsx(
                    "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[12.5px] normal-case tracking-normal transition-colors",
                    isActive
                      ? "bg-primary-600/20 text-primary-300 font-medium"
                      : "text-slate-300 font-normal hover:text-white hover:bg-slate-800"
                  )}
                >
                  <Icon className={clsx("w-3.5 h-3.5 shrink-0", isActive ? "text-primary-400" : "text-slate-400")} />
                  <span className="truncate">{item.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
