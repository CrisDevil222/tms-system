"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import PageHeader from "@/components/ui/PageHeader";
import TabProfile from "@/components/cau-hinh/TabProfile";
import TabUserManagement from "@/components/cau-hinh/TabUserManagement";
import TabCompanyInfo from "@/components/cau-hinh/TabCompanyInfo";
import TabPhanQuyen from "@/components/cau-hinh/TabPhanQuyen";
import { Settings, Shield, Building2, KeyRound, AlertTriangle } from "lucide-react";
import clsx from "clsx";

export default function CauHinhPage() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.vaiTro === 'admin';
  const [activeTab, setActiveTab] = useState('profile');
  const [hasUnsavedPerms, setHasUnsavedPerms] = useState(false);
  const [pendingTabId, setPendingTabId] = useState<string | null>(null);

  const tabs = [
    { id: 'profile', name: 'Tài khoản của tôi', icon: Settings, visible: true },
    { id: 'users', name: 'Quản lý tài khoản', icon: Shield, visible: isAdmin },
    { id: 'permissions', name: 'Phân quyền', icon: KeyRound, visible: isAdmin },
    { id: 'company', name: 'Thông tin công ty', icon: Building2, visible: isAdmin },
  ].filter(t => t.visible);

  const handleSelectTab = (tabId: string) => {
    if (tabId === activeTab) return;
    if (activeTab === 'permissions' && hasUnsavedPerms) {
      setPendingTabId(tabId);
      return;
    }
    setActiveTab(tabId);
  };

  const handleConfirmDiscardTab = () => {
    if (pendingTabId) {
      setHasUnsavedPerms(false);
      setActiveTab(pendingTabId);
      setPendingTabId(null);
    }
  };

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
              onClick={() => handleSelectTab(tab.id)}
              className={clsx(
                "flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors cursor-pointer",
                activeTab === tab.id
                  ? "border-primary-600 text-primary-600"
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
          {activeTab === 'users' && isAdmin && <div className="-mt-2"><TabUserManagement /></div>}
          {activeTab === 'permissions' && isAdmin && (
            <div className="-mt-2">
              <TabPhanQuyen onDirtyChange={setHasUnsavedPerms} />
            </div>
          )}
          {activeTab === 'company' && isAdmin && <TabCompanyInfo />}
        </div>
      </div>

      {pendingTabId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setPendingTabId(null)}
          />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md p-6 border border-slate-200">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-full bg-amber-100 text-amber-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">Có thay đổi chưa được lưu</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Bạn đang có thay đổi phân quyền chưa lưu. Nếu chuyển sang tab khác, các thay đổi này sẽ bị mất.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPendingTabId(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Ở lại
              </button>
              <button
                type="button"
                onClick={handleConfirmDiscardTab}
                className="px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors cursor-pointer"
              >
                Bỏ thay đổi & Chuyển tab
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

