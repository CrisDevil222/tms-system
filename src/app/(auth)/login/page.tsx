"use client";

import { useState, useEffect } from "react";
import { signIn } from "next-auth/react";
import { Loader2, Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const savedEmail = localStorage.getItem("rememberedEmail");
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Email hoặc mật khẩu không đúng.");
      } else {
        if (rememberMe) {
          localStorage.setItem("rememberedEmail", email);
        } else {
          localStorage.removeItem("rememberedEmail");
        }
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-between bg-white px-5 pt-7 pb-6 overflow-x-hidden">
      {/* Background image (60% transparent over white) */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-40 pointer-events-none"
        style={{ backgroundImage: "url('/images/login-bg.webp')" }}
      />

      {/* Soft radial lift behind top-center logo so dark typography stays crisp */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[1] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 42% 30% at 50% 17%, rgba(255, 255, 255, 0.52) 0%, rgba(255, 255, 255, 0.14) 62%, rgba(255, 255, 255, 0) 100%)",
        }}
      />

      {/* Main Centered Stack: Transparent Logo + Login Card */}
      <main className="relative z-[2] w-full max-w-[460px] mt-3 sm:mt-4 mb-auto flex flex-col items-center gap-7 sm:gap-8">
        <div className="w-full flex justify-center items-center px-3 py-1">
          <img
            src="/images/hung-lien-logo.png"
            alt="Hung Lien Logistics"
            className="h-40 sm:h-52 w-auto object-contain select-none drop-shadow-[0_2px_12px_rgba(255,255,255,0.92)]"
          />
        </div>

        <section
          aria-label="Đăng nhập hệ thống"
          className="w-full bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-[20px] shadow-[0_20px_45px_-12px_rgba(15,23,42,0.22),0_4px_16px_-4px_rgba(15,23,42,0.08)] px-6 sm:px-8 py-7 sm:py-8"
        >
          <div className="text-center mb-6">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-1.5">
              Đăng nhập tài khoản
            </h1>
            <p className="text-[13.5px] text-slate-500">
              Hệ thống Quản trị Vận tải — Hùng Liên Logistics
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label
                htmlFor="login-email"
                className="block text-[13.5px] font-semibold text-slate-700 mb-1.5"
              >
                Tên đăng nhập / Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-[14.5px] text-slate-900 bg-white border-[1.5px] border-slate-300 rounded-xl shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-[3px] focus:ring-[#c8102e]/15 focus:border-[#c8102e] transition"
                placeholder="admin@hunglien.com.vn"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-[13.5px] font-semibold text-slate-700 mb-1.5"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 pr-11 text-[14.5px] text-slate-900 bg-white border-[1.5px] border-slate-300 rounded-xl shadow-sm placeholder:text-slate-400 focus:outline-none focus:ring-[3px] focus:ring-[#c8102e]/15 focus:border-[#c8102e] transition"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute inset-y-0 right-1.5 my-auto h-8 w-8 flex items-center justify-center rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[13.5px]">
              <label
                htmlFor="remember-me"
                className="inline-flex items-center gap-2 text-slate-600 cursor-pointer select-none mb-0 font-normal"
              >
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 accent-[#c8102e] border-slate-300 rounded cursor-pointer focus:ring-[#c8102e]"
                />
                <span>Nhớ mật khẩu</span>
              </label>

              <Link
                href="/quen-mat-khau"
                className="font-semibold text-[#c8102e] hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>

            {error && (
              <div className="text-red-600 text-sm font-medium text-center bg-red-50 p-3 rounded-xl border border-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center py-3 px-4 rounded-xl text-[15px] font-semibold text-white bg-gradient-to-br from-[#d1122f] to-[#a50b22] hover:brightness-105 shadow-[0_8px_20px_-6px_rgba(185,28,28,0.55)] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#c8102e] disabled:opacity-70 transition cursor-pointer"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Đăng nhập"}
            </button>
          </form>
        </section>
      </main>

      {/* Bottom Footer */}
      <footer className="relative z-[2] mt-5 px-5 py-2 rounded-full bg-white/90 backdrop-blur-sm border border-slate-200/80 shadow-sm text-[13px] font-medium text-slate-700 text-center">
        2026. Bản quyền thuộc về DNVT Hùng Liên.
      </footer>
    </div>
  );
}
