"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex h-[80vh] flex-col items-center justify-center p-6 text-center">
      <div className="rounded-full bg-red-100 p-4 mb-4">
        <AlertCircle className="h-10 w-10 text-red-600" />
      </div>
      <h2 className="mb-2 text-2xl font-bold text-gray-800">Đã xảy ra lỗi hệ thống</h2>
      <p className="mb-6 text-gray-600 max-w-md">
        Không thể tải trang này. Lỗi có thể do dữ liệu không hợp lệ hoặc sự cố máy chủ tạm thời.
      </p>
      
      <div className="bg-gray-50 p-4 rounded-md border border-gray-200 mb-8 max-w-lg w-full overflow-auto text-left">
        <p className="text-sm font-mono text-red-500 break-all">{error.message || "Lỗi không xác định"}</p>
      </div>

      <div className="flex space-x-4">
        <button
          onClick={() => reset()}
          className="rounded-md bg-blue-600 px-6 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Thử lại
        </button>
        <Link
          href="/"
          className="rounded-md border border-gray-300 bg-white px-6 py-2.5 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}

