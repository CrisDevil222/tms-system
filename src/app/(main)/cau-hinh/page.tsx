"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import PageHeader from "@/components/ui/PageHeader";
import TabProfile from "@/components/cau-hinh/TabProfile";
import TabUserManagement from "@/components/cau-hinh/TabUserManagement";
import TabCompanyInfo from "@/components/cau-hinh/TabCompanyInfo";
import TabPhanQuyen from "@/components/cau-hinh/TabPhanQuyen";
import { Settings, Shield, Building2, KeyRound } from "lucide-react";
import clsx from "clsx";

export default function CauHinhPage() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.vaiTro === 'admin';
  const [activeTab, setActiveTab] = useState('profile');

  const tabs = [
    { id: 'profile', name: 'Tài khoản của tôi', icon: Settings, visible: true },
    { id: 'users', name: 'Quản lý tài khoản', icon: Shield, visible: isAdmin },
    { id: 'permissions', name: 'Phân quyền', icon: KeyRound, visible: isAdmin },
    { id: 'company', name: 'Thông tin công ty', icon: Building2, visible: isAdmin },
  ].filter(t => t.visible);

  return (
    <div className="p-6">
      <PageHeader 
        title="Cấu hình hệ thống" 
        
      />
      
      <div className="mt-6">
        <div className="flex space-x-1 border-b border-slate-200 mb-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={clsx(
                "flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors",
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.name}
            </button>
          ))}
        </div>

        <div>
          {activeTab === 'profile' && <TabProfile />}
          {activeTab === 'users' && isAdmin && <div className="-mt-6"><TabUserManagement /></div>}
          {activeTab === 'permissions' && isAdmin && <div className="-mt-6"><TabPhanQuyen /></div>}
          {activeTab === 'company' && isAdmin && <TabCompanyInfo />}
        </div>
      </div>
    </div>
  );
}

