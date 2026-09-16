"use client";

import { useState, useEffect } from "react";
import { signIn } from "next-auth/react";
import { Loader2, Truck, Eye, EyeOff } from "lucide-react";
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
    } catch (err) {
      setError("Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side (Gradient) */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-900 via-blue-800 to-primary flex-col justify-between p-12 text-white">
        <div>
          <div className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shadow-lg transform -rotate-6 mb-8">
            <Truck className="w-10 h-10 text-white transform rotate-6" />
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight mb-4 leading-tight">
            PHẦN MỀM <br /> QUẢN TRỊ VẬN TẢI
          </h1>
          <p className="text-blue-100 text-lg max-w-md">
            Hệ thống quản lý toàn diện dành cho doanh nghiệp vận tải Việt Nam. Quản lý lô hàng, xe, tài xế và mẫu in chuyên nghiệp.
          </p>
        </div>
        
        {/* Simple SVG Illustration */}
        <div className="opacity-80">
          <svg viewBox="0 0 800 400" className="w-full max-w-lg" xmlns="http://www.w3.org/2000/svg">
            <path d="M100,300 L700,300" stroke="rgba(255,255,255,0.2)" strokeWidth="4" />
            <rect x="250" y="150" width="300" height="120" rx="10" fill="rgba(255,255,255,0.15)" />
            <rect x="560" y="200" width="90" height="70" rx="10" fill="rgba(255,255,255,0.25)" />
            <circle cx="320" cy="280" r="25" fill="rgba(255,255,255,0.3)" />
            <circle cx="480" cy="280" r="25" fill="rgba(255,255,255,0.3)" />
            <circle cx="610" cy="280" r="25" fill="rgba(255,255,255,0.3)" />
            <path d="M560,200 L610,160 L650,200" fill="rgba(255,255,255,0.15)" />
          </svg>
        </div>
      </div>

      {/* Right side (Form) */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-white p-8 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex justify-center mb-8">
            <div className="w-16 h-16 bg-primary-600 rounded-2xl flex items-center justify-center shadow-lg transform -rotate-6">
              <Truck className="w-10 h-10 text-white transform rotate-6" />
            </div>
          </div>
          
          <h2 className="text-3xl font-bold text-slate-900 mb-2">Đăng nhập tài khoản</h2>
          <p className="text-slate-500 mb-8">Vui lòng nhập thông tin để truy cập hệ thống</p>
          
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 border border-slate-300 rounded-xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition"
                placeholder="admin@demo.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Mật khẩu</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-xl shadow-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-primary focus:ring-primary border-slate-300 rounded cursor-pointer"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-slate-700 cursor-pointer">
                  Nhớ mật khẩu
                </label>
              </div>

              <div className="text-sm">
                <Link href="/quen-mat-khau" className="font-medium text-primary hover:text-primary-600">
                  Quên mật khẩu?
                </Link>
              </div>
            </div>

            {error && (
              <div className="text-red-500 text-sm font-medium text-center bg-red-50 p-3 rounded-lg border border-red-100">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:bg-primary-600/70 transition"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Đăng nhập"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
