"use client";
import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { useSession, signOut } from "next-auth/react";

export type HanhDong = "xem" | "them" | "sua" | "xoa" | "inAn" | "xuatDuLieu";

export interface Permission {
  maChucNang: string;
  xem: boolean;
  them: boolean;
  sua: boolean;
  xoa: boolean;
  inAn: boolean;
  xuatDuLieu: boolean;
  toanQuyen: boolean;
}

interface PermissionContextType {
  permissions: Permission[];
  isLoading: boolean;
  canAccessMonitor: boolean;
  canAccessOverview: boolean;
  can: (maChucNang: string, hanhDong: HanhDong) => boolean;
}

const PermissionContext = createContext<PermissionContextType>({
  permissions: [],
  isLoading: true,
  canAccessMonitor: false,
  canAccessOverview: false,
  can: () => false
});

export const PermissionProvider = ({ children }: { children: ReactNode }) => {
  const { data: session, status, update } = useSession();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [canAccessMonitor, setCanAccessMonitor] = useState(false);
  const [canAccessOverview, setCanAccessOverview] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const sessionUserId = session?.user?.id;
  const sessionUserEmail = session?.user?.email;
  const sessionUserName = session?.user?.name;

  useEffect(() => {
    if (status === "loading") return;
    
    if (status === "unauthenticated" || !sessionUserId) {
      setPermissions([]);
      setCanAccessMonitor(false);
      setCanAccessOverview(false);
      setIsLoading(false);
      return;
    }

    const fetchPermissions = async () => {
      try {
        const res = await fetch("/api/auth/my-permissions");
        if (res.ok) {
          const json = await res.json();
          setPermissions(json.data || []);
          setCanAccessMonitor(Boolean(json.canAccessMonitor));
          setCanAccessOverview(Boolean(json.canAccessOverview));
        } else {
          setPermissions([]);
          setCanAccessMonitor(false);
          setCanAccessOverview(false);
        }
      } catch (err) {
        console.error("Failed to fetch permissions", err);
        setPermissions([]);
        setCanAccessMonitor(false);
        setCanAccessOverview(false);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPermissions();
  }, [status, sessionUserId, sessionUserEmail, sessionUserName]);

  const kickedRef = useRef(false);
  const lastSyncKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (status !== "authenticated" || !sessionUserId) return;

    const verifyActiveSession = async () => {
      if (kickedRef.current) return;
      try {
        const res = await fetch("/api/auth/check-session", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (json.valid === false && (json.reason === "other_device" || json.reason === "locked")) {
          kickedRef.current = true;
          alert(
            json.reason === "other_device"
              ? "Tài khoản này đã được đăng nhập trên thiết bị/trình duyệt khác. Phiên làm việc hiện tại sẽ tự động đăng xuất."
              : "Tài khoản của bạn đã bị khóa."
          );
          await signOut({ callbackUrl: "/login?reason=other_device" });
          return;
        }

        if (
          json.valid === true &&
          ((json.email && json.email !== sessionUserEmail) ||
            (json.hoTen && json.hoTen !== sessionUserName))
        ) {
          const syncKey = `${json.email ?? ""}|${json.hoTen ?? ""}`;
          if (lastSyncKeyRef.current !== syncKey) {
            lastSyncKeyRef.current = syncKey;
            await update();
          }
        }
      } catch {
        // ignore transient network errors
      }
    };

    verifyActiveSession();
    const interval = setInterval(verifyActiveSession, 15000);
    const onFocus = () => verifyActiveSession();
    window.addEventListener("focus", onFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [status, sessionUserId, sessionUserEmail, sessionUserName, update]);

  const can = (maChucNang: string, hanhDong: HanhDong) => {
    const perm = permissions.find(p => p.maChucNang === maChucNang);
    if (!perm) return false;
    if (perm.toanQuyen) return true;
    return !!perm[hanhDong];
  };

  return (
    <PermissionContext.Provider value={{ permissions, isLoading, canAccessMonitor, canAccessOverview, can }}>
      {children}
    </PermissionContext.Provider>
  );
};

export function usePermissions() {
  return useContext(PermissionContext);
}
