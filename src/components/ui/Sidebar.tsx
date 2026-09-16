"use client";
import { useSession, signOut } from "next-auth/react";


import Link from "next/link";
import { usePathname } from "next/navigation";
import { Shield, LogOut, LayoutDashboard, Package, FileText, Settings, Users, Truck, UserCircle, Car, Anchor, Map, Ship, Route, Box } from "lucide-react";
import clsx from "clsx";

const NAV_ITEMS = [
  { name: "Tổng quan", href: "/", icon: LayoutDashboard },
  { name: "Lô hàng", href: "/lo-hang", icon: Package },
  { name: "Điều xe", href: "/dieu-xe", icon: Route },
  { name: "Quản lý CONT", href: "/quan-ly-cont", icon: Box },
  { name: "Mẫu đơn phiếu", href: "/templates", icon: FileText },
  { name: "Khách hàng", href: "/khach-hang", icon: Users },
  { name: "Xe", href: "/xe", icon: Truck },
  { name: "Rơ-mooc", href: "/ro-mooc", icon: Car },
  { name: "Tài xế", href: "/tai-xe", icon: UserCircle },
  { name: "Cảng/Depot", href: "/cang-depot", icon: Anchor },
  { name: "Tuyến đường", href: "/tuyen-duong", icon: Map },
  { name: "Hãng tàu", href: "/hang-tau", icon: Ship },
  { name: "Cấu hình", href: "/cau-hinh", icon: Settings },
  
];



export default function Sidebar() {
  const { data: session } = useSession();
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-sidebar-bg text-sidebar-text flex-shrink-0 flex flex-col transition-all duration-300">
      <div className="h-16 flex items-center px-6 border-b border-sidebar-hover">
        <span className="text-xl font-bold tracking-wider text-white">TMS System</span>
      </div>
      
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="px-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            const Icon = item.icon;
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={clsx(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors",
                  isActive 
                    ? "bg-sidebar-active text-white" 
                    : "text-slate-300 hover:bg-sidebar-hover hover:text-white"
                )}
              >
                <Icon className="w-5 h-5" />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>
      
      <div className="p-4 border-t border-sidebar-hover">
        <div className="flex items-center gap-3 w-full">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-sm font-bold text-white bg-blue-600">
            {session?.user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate text-white">{session?.user?.name || 'User'}</div>
            <div className="text-xs text-slate-400 truncate">{session?.user?.email}</div>
          </div>
          <button onClick={() => signOut()} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
