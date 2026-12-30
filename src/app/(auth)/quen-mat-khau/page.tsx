"use client";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import Link from "next/link";

export default function QuenMatKhauPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [demoLink, setDemoLink] = useState("");

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    setDemoLink("");

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      
      const data = await res.json();
      
      if (!res.ok) {
        throw new Error(data.error || "Lỗi API");
      }
      
      setMsg("Nếu email tồn tại, yêu cầu đã được ghi nhận.");
      
      if (data.token) {
        setDemoLink(`/reset-mat-khau?token=${data.token}`);
      }
    } catch (err: any) {
      console.error("Fetch Error:", err);
      setMsg(err.message || "Có lỗi xảy ra, vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md bg-white py-8 px-4 shadow-xl shadow-slate-200/50 sm:rounded-2xl sm:px-10 border border-slate-100">
        <h2 className="text-2xl font-bold text-slate-900 mb-6 text-center">Quên mật khẩu</h2>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email của bạn</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              placeholder="admin@hunglien.com.vn"
            />
          </div>

          {msg && (
            <div className="text-sm font-medium text-center bg-blue-50 text-blue-700 p-3 rounded-lg border border-blue-100">
              {msg}
            </div>
          )}

          {demoLink && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
              <p className="text-sm text-amber-800 font-medium mb-2">
                Bản demo - trong thực tế link này sẽ được gửi qua email:
              </p>
              <Link href={demoLink} className="text-sm text-primary-600 hover:underline break-all block">
                {typeof window !== 'undefined' ? window.location.origin : ''}{demoLink}
              </Link>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center py-3 px-4 rounded-xl shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 transition"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Gửi yêu cầu"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm">
          <Link href="/login" className="text-primary-600 hover:text-primary-700 font-medium">
            Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}
