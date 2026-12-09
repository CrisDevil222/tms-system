"use client";
import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wrench, Shield, LogOut, LayoutDashboard, Package, FileText, Settings, Users, Truck, UserCircle, Car, Anchor, Map, Ship, Route, Box, Droplet, DollarSign, Coins, BoxSelect, Fuel, Droplets, ChevronDown, ChevronRight, Search } from "lucide-react";
import clsx from "clsx";
import { usePermissions } from "@/hooks/usePermissions";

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
      { name: "Hãng tàu", href: "/hang-tau", icon: Ship, maChucNang: "hang_tau" },
      { name: "Đại lý", href: "/dai-ly", icon: FileText },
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
  { items: [{ name: "Cấu hình", href: "/cau-hinh", icon: Settings }] },
];

export default function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const { can, isLoading } = usePermissions();

  const [search, setSearch] = useState("");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  useEffect(() => {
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

  const toggleGroup = (name: string) => {
    setExpandedGroups(prev => {
      const next = { ...prev, [name]: !prev[name] };
      localStorage.setItem("sidebar-group-state", JSON.stringify(next));
      return next;
    });
  };

  const isSearching = search.trim().length > 0;
  const lowerSearch = search.toLowerCase();

  return (
    <aside className="w-64 bg-sidebar-bg text-sidebar-text flex-shrink-0 flex flex-col transition-all duration-300">
      <div className="h-16 flex items-center px-6 border-b border-sidebar-hover shrink-0">
        <span className="text-xl font-bold tracking-wider text-white">TMS System</span>
      </div>
      
      <div className="p-3 border-b border-sidebar-hover shrink-0">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-sidebar-muted" />
          <input
            type="text"
            placeholder="Tìm kiếm menu..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-sidebar-hover/30 border border-sidebar-hover rounded-md text-sm text-white placeholder-sidebar-muted focus:outline-none focus:ring-1 focus:ring-primary-500"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        <nav className="px-3 space-y-1">
          {MENU_DATA.map((group, gIdx) => {
            const filteredItems = group.items.filter((item: any) => {
              if (item.maChucNang && !isLoading && !can(item.maChucNang, "xem")) return false;
              if (isSearching && !item.name.toLowerCase().includes(lowerSearch)) return false;
              return true;
            });

            if (filteredItems.length === 0) return null;

            if (!group.groupName) {
              return filteredItems.map(item => {
                const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={clsx(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors uppercase",
                      isActive 
                        ? "bg-primary-600 text-white" 
                        : "text-sidebar-muted hover:bg-sidebar-hover hover:text-white"
                    )}
                  >
                    <Icon className={clsx("w-5 h-5", isActive ? "text-white" : "text-sidebar-icon")} />
                    {item.name}
                  </Link>
                );
              });
            }

            const GroupIcon = group.icon;
            const isExpanded = isSearching || expandedGroups[group.groupName];

            return (
              <div key={group.groupName} className="mb-1">
                <button
                  onClick={() => toggleGroup(group.groupName!)}
                  className="flex items-center justify-between w-full px-3 py-2 text-sidebar-muted hover:text-white hover:bg-sidebar-hover/50 rounded-lg transition-colors group"
                >
                  <div className="flex items-center gap-3 font-semibold text-sm uppercase tracking-wider">
                    {GroupIcon && <GroupIcon className="w-4 h-4 text-sidebar-icon group-hover:text-sidebar-muted transition-colors" />}
                    {group.groupName}
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </button>
                
                {isExpanded && (
                  <div className="mt-1 space-y-1 pl-2">
                    {filteredItems.map(item => {
                      const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          className={clsx(
                            "flex items-center gap-3 px-3 py-2 rounded-md font-medium text-sm transition-colors relative before:absolute before:left-0 before:top-1/2 before:-translate-y-1/2 before:w-1 before:h-1 before:rounded-full before:bg-sidebar-muted uppercase",
                            isActive 
                              ? "bg-primary-600/10 text-primary-400 before:bg-primary-500" 
                              : "text-sidebar-muted hover:text-white hover:bg-sidebar-hover before:opacity-0 hover:before:opacity-100"
                          )}
                        >
                          <Icon className={clsx("w-4 h-4", isActive ? "text-primary-400" : "text-sidebar-icon")} />
                          {item.name}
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

      <div className="p-4 border-t border-sidebar-hover shrink-0">
        <div className="flex items-center gap-3 px-3 py-2 mb-2 rounded-lg bg-sidebar-hover/50">
          <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold shrink-0">
            {session?.user?.name?.charAt(0) || "U"}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">
              {session?.user?.name}
            </p>
            <p className="text-xs text-sidebar-muted truncate">
              {session?.user?.email}
            </p>
          </div>
        </div>
        <button
          onClick={() => signOut()}
          className="flex items-center gap-3 px-3 py-2.5 w-full rounded-lg font-medium text-sidebar-muted hover:bg-red-500/10 hover:text-red-400 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          Đăng xuất
        </button>
      </div>
    </aside>
  );
}
