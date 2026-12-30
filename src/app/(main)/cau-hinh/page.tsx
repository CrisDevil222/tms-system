"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import PageHeader from "@/components/ui/PageHeader";
import TabProfile from "@/components/cau-hinh/TabProfile";
import TabUserManagement from "@/components/cau-hinh/TabUserManagement";
import TabCompanyInfo from "@/components/cau-hinh/TabCompanyInfo";
import TabPhanQuyen from "@/components/cau-hinh/TabPhanQuyen";
import TabPhanQuyenTaiKhoan from "@/components/cau-hinh/TabPhanQuyenTaiKhoan";
import {
  Settings,
  Shield,
  Building2,
  KeyRound,
  AlertTriangle,
  Users,
  UserCog,
} from "lucide-react";
import clsx from "clsx";

type PermissionMode = "roles" | "users";

export default function CauHinhPage() {
  const { data: session } = useSession();
  const isAdmin = (session?.user as any)?.vaiTro === 'admin';
  const [activeTab, setActiveTab] = useState('profile');
  const [permissionMode, setPermissionMode] = useState<PermissionMode>('roles');
  const [selectedPermissionUserId, setSelectedPermissionUserId] = useState<number | null>(null);
  const [hasUnsavedPerms, setHasUnsavedPerms] = useState(false);
  const [pendingTabId, setPendingTabId] = useState<string | null>(null);
  const [pendingPermissionMode, setPendingPermissionMode] = useState<PermissionMode | null>(null);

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
      setPendingPermissionMode(null);
      return;
    }
    setActiveTab(tabId);
  };

  const handleSelectPermissionMode = (mode: PermissionMode) => {
    if (mode === permissionMode) return;
    if (hasUnsavedPerms) {
      setPendingPermissionMode(mode);
      setPendingTabId(null);
      return;
    }
    setPermissionMode(mode);
  };

  const handleOpenUserPermissions = (userId: number) => {
    setSelectedPermissionUserId(userId);
    setPermissionMode('users');
    setActiveTab('permissions');
  };

  const handleConfirmDiscard = () => {
    setHasUnsavedPerms(false);
    if (pendingTabId) {
      setActiveTab(pendingTabId);
      setPendingTabId(null);
    }
    if (pendingPermissionMode) {
      setPermissionMode(pendingPermissionMode);
      setPendingPermissionMode(null);
    }
  };

  const hasPendingDiscardModal = Boolean(pendingTabId || pendingPermissionMode);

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
          {activeTab === 'users' && isAdmin && (
            <div className="-mt-2">
              <TabUserManagement onManagePermissions={handleOpenUserPermissions} />
            </div>
          )}
          {activeTab === 'permissions' && isAdmin && (
            <div className="-mt-2 space-y-3">
              {/* Thanh chuyển chế độ tách biệt: Theo loại tài khoản (Vai trò) vs Theo từng tài khoản */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-2 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleSelectPermissionMode('roles')}
                    className={clsx(
                      "inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                      permissionMode === 'roles'
                        ? "bg-white text-primary-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-800"
                    )}
                  >
                    <Users className="w-4 h-4" />
                    Theo loại tài khoản (Vai trò)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectPermissionMode('users')}
                    className={clsx(
                      "inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                      permissionMode === 'users'
                        ? "bg-white text-indigo-700 shadow-xs"
                        : "text-slate-600 hover:text-slate-800"
                    )}
                  >
                    <UserCog className="w-4 h-4" />
                    Theo từng tài khoản
                  </button>
                </div>

                <p className="text-xs text-slate-500 px-2">
                  {permissionMode === 'roles'
                    ? "Áp dụng chung cho toàn bộ tài khoản thuộc cùng loại vai trò."
                    : "Tùy chỉnh quyền riêng cho từng tài khoản, tách biệt với quyền chung của vai trò."}
                </p>
              </div>

              {permissionMode === 'roles' ? (
                <TabPhanQuyen onDirtyChange={setHasUnsavedPerms} />
              ) : (
                <TabPhanQuyenTaiKhoan
                  key={selectedPermissionUserId ?? 'default'}
                  initialUserId={selectedPermissionUserId}
                  onDirtyChange={setHasUnsavedPerms}
                />
              )}
            </div>
          )}
          {activeTab === 'company' && isAdmin && <TabCompanyInfo />}
        </div>
      </div>

      {hasPendingDiscardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => {
              setPendingTabId(null);
              setPendingPermissionMode(null);
            }}
          />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md p-6 border border-slate-200">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-full bg-amber-100 text-amber-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">Có thay đổi chưa được lưu</h3>
                <p className="text-sm text-slate-600 mt-1">
                  Bạn đang có thay đổi phân quyền chưa lưu. Nếu chuyển mục khác, các thay đổi này sẽ bị mất.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 mt-6 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setPendingTabId(null);
                  setPendingPermissionMode(null);
                }}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Ở lại
              </button>
              <button
                type="button"
                onClick={handleConfirmDiscard}
                className="px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 rounded-lg transition-colors cursor-pointer"
              >
                Bỏ thay đổi & Chuyển
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

