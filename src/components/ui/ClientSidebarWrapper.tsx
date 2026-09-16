"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import { SessionProvider } from "next-auth/react";

export default function ClientSidebarWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";

  if (isLoginPage) {
    return <SessionProvider>{children}</SessionProvider>;
  }

  return (
    <SessionProvider>
      <div className="flex h-screen bg-slate-100">
        <Sidebar />
        <main className="flex-1 overflow-auto bg-slate-50">
          {children}
        </main>
      </div>
    </SessionProvider>
  );
}
