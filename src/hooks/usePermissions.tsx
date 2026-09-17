"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { useSession } from "next-auth/react";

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
  can: (maChucNang: string, hanhDong: HanhDong) => boolean;
}

const PermissionContext = createContext<PermissionContextType>({
  permissions: [],
  isLoading: true,
  can: () => false
});

export const PermissionProvider = ({ children }: { children: ReactNode }) => {
  const { data: session, status } = useSession();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (status === "loading") return;
    
    if (status === "unauthenticated" || !session) {
      setPermissions([]);
      setIsLoading(false);
      return;
    }

    const fetchPermissions = async () => {
      try {
        const res = await fetch("/api/auth/my-permissions");
        if (res.ok) {
          const json = await res.json();
          setPermissions(json.data || []);
        } else {
          setPermissions([]);
        }
      } catch (err) {
        console.error("Failed to fetch permissions", err);
        setPermissions([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPermissions();
  }, [status, session]);

  const can = (maChucNang: string, hanhDong: HanhDong) => {
    const perm = permissions.find(p => p.maChucNang === maChucNang);
    if (!perm) return false;
    if (perm.toanQuyen) return true;
    return !!perm[hanhDong];
  };

  return (
    <PermissionContext.Provider value={{ permissions, isLoading, can }}>
      {children}
    </PermissionContext.Provider>
  );
};

export function usePermissions() {
  return useContext(PermissionContext);
}
