"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useSession } from "next-auth/react";
import DataTable from "@/components/ui/DataTable";
import UserFormModal from "./UserFormModal";
import FormModal from "@/components/ui/FormModal";
import StatusBadge from "@/components/ui/StatusBadge";
import { createColumnHelper } from "@tanstack/react-table";
import {
  Search,
  Plus,
  Loader2,
  Edit,
  KeyRound,
  Trash2,
  Eye,
  EyeOff,
  RefreshCw,
  Copy,
  Check,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  FileSpreadsheet,
} from "lucide-react";

const columnHelper = createColumnHelper<any>();

export default function AccountsPage({
  onManagePermissions,
}: {
  onManagePermissions?: (userId: number) => void;
} = {}) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState<any>(null);
  const [sessionPasswords, setSessionPasswords] = useState<Record<number, string>>({});
  const [isExporting, setIsExporting] = useState(false);

  // Modal cấp lại / đổi mật khẩu nhanh
  const [resetTarget, setResetTarget] = useState<any>(null);
  const [resetPwdInput, setResetPwdInput] = useState("");
  const [showResetPwd, setShowResetPwd] = useState(false);
  const [resetPwdError, setResetPwdError] = useState("");
  const [isResettingPwd, setIsResettingPwd] = useState(false);

  // Modal hiển thị mật khẩu mới để copy
  const [tempPassword, setTempPassword] = useState("");
  const [pwdModalTitle, setPwdModalTitle] = useState("Tạo tài khoản thành công!");
  const [copiedPwd, setCopiedPwd] = useState(false);

  // Toast thông báo
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const { data: session, update: updateSession } = useSession();
  const currentUser = session?.user as any;

  const showToast = useCallback((msg: string, type: "success" | "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/users?search=${encodeURIComponent(search)}`);
      if (res.status === 403) {
        showToast("Bạn không có quyền truy cập", "error");
        return;
      }
      const json = await res.json();
      if (json.data) setData(json.data);
    } catch (error) {
      console.error(error);
      showToast("Lỗi tải danh sách tài khoản", "error");
    } finally {
      setLoading(false);
    }
  }, [search, showToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 350);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleDeleteUser = async (id: number, email: string) => {
    if (!confirm(`Bạn có chắc muốn xóa tài khoản ${email}? Hành động này không thể hoàn tác.`)) {
      return;
    }
    try {
      const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
      const result = await res.json();
      if (!res.ok) {
        showToast(result.error || "Lỗi xóa tài khoản", "error");
      } else {
        showToast(`Đã xóa tài khoản ${email}`, "success");
        loadData();
      }
    } catch (error) {
      showToast("Lỗi hệ thống khi xóa tài khoản", "error");
    }
  };

  const handleSubmitUser = async (formData: any): Promise<boolean> => {
    try {
      const url = editingData ? `/api/users/${editingData.id}` : "/api/users";
      const method = editingData ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await res.json();
      if (!res.ok) {
        showToast(result.error || "Lỗi lưu tài khoản", "error");
        return false;
      }

      if (!editingData && result.tempPassword) {
        if (result.data?.id) {
          setSessionPasswords((prev) => ({
            ...prev,
            [result.data.id]: result.tempPassword,
          }));
        }
        setPwdModalTitle("Tạo tài khoản thành công!");
        setTempPassword(result.tempPassword);
        setCopiedPwd(false);
      } else if (editingData && formData.matKhau) {
        setSessionPasswords((prev) => ({
          ...prev,
          [editingData.id]: formData.matKhau,
        }));
        showToast("Cập nhật tài khoản và đổi mật khẩu thành công!", "success");
      } else {
        showToast(editingData ? "Cập nhật tài khoản thành công!" : "Tạo tài khoản thành công!", "success");
      }

      if (editingIsSelf) {
        await updateSession();
      }

      loadData();
      return true;
    } catch (error) {
      console.error(error);
      showToast("Lỗi hệ thống", "error");
      return false;
    }
  };

  const openResetModal = (user: any) => {
    setResetTarget(user);
    setResetPwdInput("");
    setShowResetPwd(false);
    setResetPwdError("");
  };

  const generateResetPasswordInput = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let pwd = "";
    for (let i = 0; i < 10; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setResetPwdInput(pwd);
    setShowResetPwd(true);
    setResetPwdError("");
  };

  const handleSubmitResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPwdInput.length < 6) {
      setResetPwdError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }

    setIsResettingPwd(true);
    setResetPwdError("");
    try {
      const res = await fetch(`/api/users/${resetTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword: resetPwdInput }),
      });
      const result = await res.json();
      if (!res.ok) {
        setResetPwdError(result.error || "Không thể đặt lại mật khẩu");
        return;
      }
      const targetId = resetTarget.id;
      const targetEmail = resetTarget.email;
      setSessionPasswords((prev) => ({
        ...prev,
        [targetId]: resetPwdInput,
      }));
      setResetTarget(null);
      setPwdModalTitle(`Đã đặt lại mật khẩu cho ${targetEmail}`);
      setTempPassword(resetPwdInput);
      setCopiedPwd(false);
      showToast(`Đã đổi mật khẩu cho ${targetEmail}`, "success");
    } catch (error) {
      setResetPwdError("Lỗi kết nối hệ thống");
    } finally {
      setIsResettingPwd(false);
    }
  };

  const handleQuickAutoReset = async () => {
    if (!resetTarget) return;
    setIsResettingPwd(true);
    setResetPwdError("");
    try {
      const res = await fetch(`/api/users/${resetTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetPassword: true }),
      });
      const result = await res.json();
      if (!res.ok) {
        setResetPwdError(result.error || "Không thể cấp lại mật khẩu");
        return;
      }
      const targetId = resetTarget.id;
      const targetEmail = resetTarget.email;
      setResetTarget(null);
      if (result.tempPassword) {
        setSessionPasswords((prev) => ({
          ...prev,
          [targetId]: result.tempPassword,
        }));
        setPwdModalTitle(`Đã cấp mật khẩu mới cho ${targetEmail}`);
        setTempPassword(result.tempPassword);
        setCopiedPwd(false);
      }
      showToast(`Đã cấp lại mật khẩu mới cho ${targetEmail}`, "success");
    } catch (error) {
      setResetPwdError("Lỗi kết nối hệ thống");
    } finally {
      setIsResettingPwd(false);
    }
  };

  const handleCopyPassword = async () => {
    if (!tempPassword) return;
    try {
      await navigator.clipboard.writeText(tempPassword);
      setCopiedPwd(true);
      setTimeout(() => setCopiedPwd(false), 2000);
    } catch (e) {
      showToast("Không thể sao chép tự động, vui lòng copy thủ công", "error");
    }
  };

  const handleExportExcel = async () => {
    if (data.length === 0) {
      showToast("Không có tài khoản nào để xuất Excel", "error");
      return;
    }
    setIsExporting(true);
    try {
      const res = await fetch("/api/users/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          search,
          sessionPasswords,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        showToast(err.error || "Không thể xuất file Excel tài khoản", "error");
        return;
      }

      const blob = await res.blob();
      const contentDisposition = res.headers.get("Content-Disposition") || "";
      const filenameMatch = contentDisposition.match(/filename="([^"]+)"/);
      const now = new Date();
      const fallbackName = `danh-sach-tai-khoan-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}.xlsx`;
      const filename = filenameMatch?.[1] || fallbackName;

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);

      showToast(`Đã xuất Excel danh sách ${data.length} tài khoản!`, "success");
    } catch (error) {
      console.error("Export users Excel error:", error);
      showToast("Lỗi khi xuất file Excel tài khoản", "error");
    } finally {
      setIsExporting(false);
    }
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor("email", {
        header: "Email",
        cell: (info) => <span className="font-medium text-slate-800">{info.getValue()}</span>,
      }),
      columnHelper.accessor("hoTen", {
        header: "Họ Tên",
        cell: (info) => <span className="text-slate-700">{info.getValue()}</span>,
      }),
      columnHelper.accessor("vaiTro", {
        header: "Vai trò",
        cell: (info) => {
          const val = info.getValue() as string;
          const row = info.row.original;
          const isSystemRole = Boolean(row.vaiTroRef?.laHeThong) || val === "admin";
          const tenVaiTro =
            row.vaiTroRef?.tenVaiTro || (val === "admin" ? "Admin" : "Nhân viên");
          const customCount = Number(row.soQuyenRieng || 0);
          return (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                  isSystemRole
                    ? "bg-purple-100 text-purple-700"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {tenVaiTro}
              </span>
              {!isSystemRole && customCount > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  +{customCount} quyền riêng
                </span>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor("trangThai", {
        header: "Trạng thái",
        cell: (info) => {
          const val = info.getValue() as string;
          return (
            <StatusBadge
              status={val === "hoat_dong" ? "success" : "danger"}
              label={val === "hoat_dong" ? "Hoạt động" : "Khóa"}
            />
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: "Thao tác",
        cell: (info) => {
          const user = info.row.original;
          const isSelf =
            currentUser?.id === user.id.toString() || currentUser?.email === user.email;
          const isAdminSystem = Boolean(user.vaiTroRef?.laHeThong);
          return (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setEditingData(user);
                  setIsModalOpen(true);
                }}
                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer"
                title="Sửa tài khoản"
              >
                <Edit className="w-4 h-4" />
              </button>
              {onManagePermissions && !isAdminSystem && (
                <button
                  type="button"
                  onClick={() => onManagePermissions(user.id)}
                  className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition cursor-pointer"
                  title="Phân quyền riêng cho tài khoản"
                >
                  <ShieldCheck className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => openResetModal(user)}
                className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition cursor-pointer"
                title="Cấp lại / Đổi mật khẩu"
              >
                <KeyRound className="w-4 h-4" />
              </button>
              {!isSelf && !isAdminSystem && (
                <button
                  type="button"
                  onClick={() => handleDeleteUser(user.id, user.email)}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                  title="Xóa tài khoản"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        },
      }),
    ],
    [currentUser, onManagePermissions]
  );

  const editingIsSelf = Boolean(
    editingData &&
      (currentUser?.id === editingData.id?.toString() ||
        currentUser?.email === editingData.email)
  );

  return (
    <div className="space-y-4">
      {/* Thanh công cụ tìm kiếm & Thêm mới */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
        <div className="flex items-center gap-3 flex-1">
          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm email, họ tên..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition text-sm"
            />
          </div>
          <span className="hidden md:inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-medium whitespace-nowrap">
            {data.length} tài khoản
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <button
            type="button"
            disabled={loading || isExporting || data.length === 0}
            onClick={handleExportExcel}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg flex items-center justify-center gap-1.5 text-sm font-medium shadow-sm transition cursor-pointer whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            title="Xuất danh sách tài khoản ra file Excel (Email, Họ tên, Vai trò, Mật khẩu)"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4" />
            )}
            Xuất Excel
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingData(null);
              setIsModalOpen(true);
            }}
            className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg flex items-center justify-center gap-1.5 text-sm font-medium shadow-sm transition cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Thêm tài khoản
          </button>
        </div>
      </div>

      {/* Thông báo trạng thái */}
      {toast && (
        <div
          className={`px-4 py-3 rounded-xl border text-sm font-medium flex items-center gap-2 ${
            toast.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-red-50 border-red-200 text-red-700"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.msg}</span>
        </div>
      )}

      {/* Bảng danh sách tài khoản */}
      <DataTable
        columns={columns}
        data={data}
        loading={loading}
        emptyMessage="Không tìm thấy tài khoản nào phù hợp"
      />

      {/* Modal Tạo / Sửa tài khoản */}
      <UserFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={editingData}
        isSelf={editingIsSelf}
        title={editingData ? "Sửa tài khoản" : "Tạo tài khoản mới"}
        onSubmit={handleSubmitUser}
      />

      {/* Modal Cấp lại / Đổi mật khẩu nhanh */}
      <FormModal
        isOpen={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Cấp lại / Đổi mật khẩu"
        width="sm"
      >
        {resetTarget && (
          <form onSubmit={handleSubmitResetPassword} autoComplete="off" className="p-5 sm:p-6 space-y-4">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm">
              <p className="font-semibold text-slate-800">{resetTarget.hoTen}</p>
              <p className="text-xs text-slate-500 mt-0.5">{resetTarget.email}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Mật khẩu mới *
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={showResetPwd ? "text" : "password"}
                    autoComplete="new-password"
                    value={resetPwdInput}
                    onChange={(e) => {
                      setResetPwdInput(e.target.value);
                      if (resetPwdError) setResetPwdError("");
                    }}
                    placeholder="Tối thiểu 6 ký tự..."
                    className="w-full pl-3 pr-9 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPwd((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    title={showResetPwd ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {showResetPwd ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={generateResetPasswordInput}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Sinh ngẫu nhiên
                </button>
              </div>
              {resetPwdError && (
                <p className="text-xs text-red-600 mt-1">{resetPwdError}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-200">
              <button
                type="button"
                disabled={isResettingPwd}
                onClick={handleQuickAutoReset}
                className="px-3 py-2 text-xs sm:text-sm font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
              >
                Sinh ngẫu nhiên & Lưu
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isResettingPwd}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {isResettingPwd && <Loader2 className="w-4 h-4 animate-spin" />}
                  Lưu mật khẩu
                </button>
              </div>
            </div>
          </form>
        )}
      </FormModal>

      {/* Modal hiển thị mật khẩu tạm thời để copy */}
      {tempPassword && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-slate-800 mb-1.5">{pwdModalTitle}</h3>
            <p className="text-sm text-slate-600 mb-4">
              Mật khẩu đăng nhập mới cho tài khoản này là:
            </p>
            <div className="flex items-center justify-between bg-slate-100 p-3 rounded-lg border border-slate-200 mb-4 gap-2">
              <span className="font-mono text-base font-bold text-primary-700 tracking-wider break-all">
                {tempPassword}
              </span>
              <button
                type="button"
                onClick={handleCopyPassword}
                className="inline-flex items-center gap-1.5 text-primary-600 hover:text-primary-800 text-sm font-medium px-3 py-1.5 bg-white rounded-md shadow-xs border border-primary-200 transition-all cursor-pointer shrink-0"
              >
                {copiedPwd ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-600">Đã copy</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-xs text-red-500 font-medium mb-5">
              Hãy sao chép và gửi lại cho nhân viên, mật khẩu sẽ không hiển thị lại sau khi đóng.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setTempPassword("");
                  setCopiedPwd(false);
                }}
                className="px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-900 transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
