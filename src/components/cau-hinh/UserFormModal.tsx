"use client";
import { useState, useEffect } from "react";
import { Eye, EyeOff, Loader2, RefreshCw } from "lucide-react";
import FormModal from "@/components/ui/FormModal";
import {
  COMPANY_EMAIL_DOMAIN,
  normalizeCompanyEmail,
  sanitizeEmailLocalPart,
} from "@/lib/emailDomain";

type UserFormModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: any) => Promise<boolean | void>;
  initialData?: any | null;
  title: string;
  isSelf?: boolean;
};

export default function UserFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  title,
  isSelf = false,
}: UserFormModalProps) {
  const [formData, setFormData] = useState({
    email: "",
    hoTen: "",
    vaiTroId: "",
    trangThai: "hoat_dong",
    matKhau: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [vaiTros, setVaiTros] = useState<any[]>([]);
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [pwdError, setPwdError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetch("/api/vai-tro")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : [];
        setVaiTros(list);
        if (!initialData && list.length > 0) {
          const nonAdmin = list.find((v: any) => !v.laHeThong);
          const defaultId = (nonAdmin ? nonAdmin.id : list[0].id).toString();
          setFormData((prev) => (prev.vaiTroId ? prev : { ...prev, vaiTroId: defaultId }));
        }
      })
      .catch((err) => console.error("Error fetching roles:", err));
    return () => {
      cancelled = true;
    };
  }, [isOpen, initialData]);

  useEffect(() => {
    if (!isOpen) return;
    setEmailError("");
    setPwdError("");
    setShowPassword(false);

    if (initialData) {
      setFormData({
        email: initialData.email || "",
        hoTen: initialData.hoTen || "",
        vaiTroId: initialData.vaiTroId?.toString() || "",
        trangThai: initialData.trangThai || "hoat_dong",
        matKhau: "",
      });
    } else {
      const nonAdmin = vaiTros.find((v) => !v.laHeThong);
      const defaultId = (nonAdmin ? nonAdmin.id : vaiTros[0]?.id)?.toString() || "";
      setFormData({
        email: "",
        hoTen: "",
        vaiTroId: defaultId,
        trangThai: "hoat_dong",
        matKhau: "",
      });
    }
  }, [initialData, isOpen]);

  const generateRandomPassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let pwd = "";
    for (let i = 0; i < 10; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setFormData((prev) => ({ ...prev, matKhau: pwd }));
    setShowPassword(true);
    setPwdError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError("");
    setPwdError("");

    let resolvedEmail = formData.email.trim();
    if (!initialData) {
      const normalized = normalizeCompanyEmail(formData.email);
      if (normalized.error || !normalized.email) {
        setEmailError(normalized.error || "Email không hợp lệ");
        return;
      }
      resolvedEmail = normalized.email;
    }

    if (formData.matKhau && formData.matKhau.length < 6) {
      setPwdError("Mật khẩu phải có ít nhất 6 ký tự.");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: any = {
        email: resolvedEmail,
        hoTen: formData.hoTen.trim(),
        vaiTroId: formData.vaiTroId ? parseInt(formData.vaiTroId, 10) : null,
        trangThai: formData.trangThai,
      };
      if (formData.matKhau) {
        payload.matKhau = formData.matKhau;
      }

      const result = await onSubmit(payload);
      if (result !== false) {
        onClose();
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isSystemProtected = Boolean(isSelf || initialData?.vaiTroRef?.laHeThong);

  return (
    <FormModal isOpen={isOpen} onClose={onClose} title={title} width="sm">
      <form onSubmit={handleSubmit} autoComplete="off" className="p-5 sm:p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Họ và tên *
          </label>
          <input
            type="text"
            required
            autoComplete="off"
            value={formData.hoTen}
            onChange={(e) => setFormData({ ...formData, hoTen: e.target.value })}
            placeholder="Nhập họ và tên"
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Email (để đăng nhập) *
          </label>
          {initialData ? (
            <input
              type="email"
              required
              autoComplete="off"
              disabled
              value={formData.email}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg outline-none disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
            />
          ) : (
            <>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  name="account-username"
                  required
                  autoComplete="off"
                  spellCheck={false}
                  value={formData.email}
                  onKeyDown={(e) => {
                    if (e.key === "@" || e.key === " ") {
                      e.preventDefault();
                    }
                  }}
                  onChange={(e) => {
                    const sanitized = sanitizeEmailLocalPart(e.target.value);
                    setFormData({ ...formData, email: sanitized });
                    if (emailError) setEmailError("");
                  }}
                  placeholder="vd: ketoan1"
                  className="flex-1 min-w-0 px-3 py-2 text-sm text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
                <span className="text-sm font-semibold text-slate-600 select-none shrink-0">
                  {COMPANY_EMAIL_DOMAIN}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Email đầy đủ:{" "}
                <span className="font-medium text-slate-700">
                  {formData.email || "..."}
                  {COMPANY_EMAIL_DOMAIN}
                </span>
              </p>
              {emailError && <p className="text-xs text-red-600 mt-1">{emailError}</p>}
            </>
          )}
        </div>

        <div className={initialData ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : ""}>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Vai trò phân quyền
            </label>
            <select
              value={formData.vaiTroId}
              disabled={isSystemProtected}
              onChange={(e) => setFormData({ ...formData, vaiTroId: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              {vaiTros.map((v) => (
                <option key={v.id} value={v.id.toString()}>
                  {v.tenVaiTro} {v.laHeThong ? "(Hệ thống)" : ""}
                </option>
              ))}
            </select>
          </div>

          {initialData && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Trạng thái
              </label>
              <select
                value={formData.trangThai}
                disabled={isSystemProtected}
                onChange={(e) => setFormData({ ...formData, trangThai: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
              >
                <option value="hoat_dong">Hoạt động</option>
                <option value="khoa">Khóa tài khoản</option>
              </select>
            </div>
          )}
        </div>

        {initialData && isSystemProtected && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            Tài khoản hệ thống hoặc tài khoản đang đăng nhập không thể tự hạ quyền hay khóa.
          </p>
        )}

        <div className={initialData ? "pt-3 border-t border-slate-100" : ""}>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            {initialData
              ? "Đặt lại mật khẩu mới (Để trống nếu không đổi)"
              : "Mật khẩu (Không bắt buộc)"}
          </label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                value={formData.matKhau}
                onChange={(e) => {
                  setFormData({ ...formData, matKhau: e.target.value });
                  if (pwdError) setPwdError("");
                }}
                placeholder={
                  initialData
                    ? "Tối thiểu 6 ký tự..."
                    : "Bỏ trống để tự sinh..."
                }
                className="w-full pl-3 pr-9 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <button
              type="button"
              onClick={generateRandomPassword}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 whitespace-nowrap transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sinh ngẫu nhiên
            </button>
          </div>
          {pwdError && <p className="text-xs text-red-600 mt-1">{pwdError}</p>}
        </div>

        <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSubmitting ? "Đang lưu..." : "Lưu tài khoản"}
          </button>
        </div>
      </form>
    </FormModal>
  );
}
