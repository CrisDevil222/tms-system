"use client";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wrench, Shield, LogOut, LayoutDashboard, Package, FileText, Settings, Users, Truck, UserCircle, Car, Anchor, Map, Ship, Route, Box, Droplet, DollarSign, Coins, BoxSelect, Fuel, Droplets } from "lucide-react";
import clsx from "clsx";
import { usePermissions } from "@/hooks/usePermissions";

const NAV_ITEMS = [
  { name: "Tổng quan", href: "/", icon: LayoutDashboard },
  { name: "Lô hàng", href: "/lo-hang", icon: Package, maChucNang: "lo_hang" },
  { name: "Điều xe", href: "/dieu-xe", icon: Route, maChucNang: "dieu_xe" },
  { name: "Quản lý CONT", href: "/quan-ly-cont", icon: Box, maChucNang: "quan_ly_cont" },
  { name: "Mẫu đơn phiếu", href: "/templates", icon: FileText, maChucNang: "mau_don_phieu" },
  { name: "Khách hàng", href: "/khach-hang", icon: Users, maChucNang: "khach_hang" },
  { name: "Xe", href: "/xe", icon: Truck, maChucNang: "xe" },
  { name: "Rơ-mooc", href: "/ro-mooc", icon: Car, maChucNang: "romooc" },
  { name: "Tài xế", href: "/tai-xe", icon: UserCircle, maChucNang: "tai_xe" },
  { name: "Cảng/Depot", href: "/cang-depot", icon: Anchor, maChucNang: "cang_depot" },
  { name: "Tuyến đường", href: "/tuyen-duong", icon: Map, maChucNang: "tuyen_duong" },
  { name: "Hãng tàu", href: "/hang-tau", icon: Ship, maChucNang: "hang_tau" },
  { name: "Hàng hóa", href: "/hang-hoa", icon: BoxSelect, maChucNang: "hang_hoa" },
  { name: "Giá cước vỏ cont", href: "/gia-cuoc-vo-cont", icon: Coins, maChucNang: "gia_cuoc_vo_cont" },
  { name: "Tỷ giá", href: "/ty-gia-tien-te", icon: DollarSign, maChucNang: "ty_gia_tien_te" },
  { name: "Định mức dầu", href: "/dinh-muc-dau", icon: Fuel, maChucNang: "dinh_muc_dau" },
  { name: "Giá dầu", href: "/gia-dau", icon: Droplet, maChucNang: "gia_dau" },
  { name: "Dầu cấp xe", href: "/dau-cap-xe", icon: Droplets, maChucNang: "dau_cap_xe" },
  
  { name: "Tạm ứng", href: "/tam-ung", icon: DollarSign, maChucNang: "tam_ung" },
  { name: "Công nợ", href: "/cong-no", icon: FileText, maChucNang: "cong_no" },
  { name: "Thu chi lái xe", href: "/thu-chi-lai-xe", icon: Coins, maChucNang: "thu_chi_lai_xe" },
  { name: "Lương lái xe", href: "/luong-lai-xe", icon: FileText, maChucNang: "luong_lai_xe" },
  
  { name: "Vật tư & Phụ tùng", href: "/vat-tu-phu-tung", icon: Wrench, maChucNang: "vat_tu_phu_tung" },
  { name: "Xuất kho", href: "/xuat-kho", icon: Wrench, maChucNang: "xuat_kho" },
  { name: "Thay thế sửa chữa", href: "/thay-sua-chua", icon: Wrench, maChucNang: "thay_sua_chua" },
  { name: "Quản lý quá hạn", href: "/quan-ly-qua-han", icon: Wrench, maChucNang: "quan_ly_qua_han" },

  
  // Báo cáo
  { name: "BC Doanh thu", href: "/bao-cao/doanh-thu-loi-nhuan", icon: FileText, maChucNang: "bao_cao_doanh_thu" },
  { name: "BC Sửa chữa", href: "/bao-cao/sua-chua", icon: FileText, maChucNang: "bao_cao_sua_chua" },
  { name: "BC Công nợ", href: "/bao-cao/cong-no", icon: FileText, maChucNang: "bao_cao_cong_no" },
  { name: "BC Lương lái xe", href: "/bao-cao/luong-lai-xe", icon: FileText, maChucNang: "bao_cao_luong" },

];

export default function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const { can, isLoading } = usePermissions();

  return (
    <aside className="w-64 bg-sidebar-bg text-sidebar-text flex-shrink-0 flex flex-col transition-all duration-300">
      <div className="h-16 flex items-center px-6 border-b border-sidebar-hover">
        <span className="text-xl font-bold tracking-wider text-white">TMS System</span>
      </div>
      
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="px-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            if (item.maChucNang && !isLoading && !can(item.maChucNang, "xem")) return null;
            
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={clsx(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors",
                  isActive 
                    ? "bg-primary-600 text-white" 
                    : "text-sidebar-muted hover:bg-sidebar-hover hover:text-white"
                )}
              >
                <Icon className={clsx("w-5 h-5", isActive ? "text-white" : "text-sidebar-icon")} />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-sidebar-hover">
        <div className="flex items-center gap-3 px-3 py-2 mb-2 rounded-lg bg-sidebar-hover/50">
          <div className="w-8 h-8 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold">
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

