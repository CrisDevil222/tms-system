"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Save,
  Lock,
  Copy,
  ChevronDown,
  Eye,
  PenLine,
  CheckCheck,
  XCircle,
  RotateCcw,
  AlertTriangle,
  ShieldCheck,
  Search,
  User as UserIcon,
  SlidersHorizontal,
} from "lucide-react";
import clsx from "clsx";

interface UserListItem {
  id: number;
  email: string;
  hoTen: string;
  vaiTro: string;
  vaiTroId: number | null;
  vaiTroRef: { tenVaiTro: string; laHeThong: boolean } | null;
  trangThai: string;
  soQuyenRieng?: number;
}

interface ChucNang {
  id: number;
  maChucNang: string;
  tenChucNang: string;
  nhom: string | null;
  thuTu: number;
}

interface PermissionValues {
  xem: boolean;
  them: boolean;
  sua: boolean;
  xoa: boolean;
  inAn: boolean;
  xuatDuLieu: boolean;
  toanQuyen: boolean;
}

interface UserPhanQuyenRow extends PermissionValues {
  userId: number;
  chucNangId: number;
  isCustom: boolean;
  roleDefaults: PermissionValues;
}

type GranularField = "xem" | "them" | "sua" | "xoa" | "inAn" | "xuatDuLieu";
type PermField = GranularField | "toanQuyen";

type PendingAction =
  | { type: "switch_user"; userId: number }
  | { type: "navigate"; href: string };

const GRANULAR_COLUMNS: { key: GranularField; label: string }[] = [
  { key: "xem", label: "Xem" },
  { key: "them", label: "Thêm" },
  { key: "sua", label: "Sửa" },
  { key: "xoa", label: "Xóa" },
  { key: "inAn", label: "In ấn" },
  { key: "xuatDuLieu", label: "Xuất DL" },
];

const NON_VIEW_FIELDS: GranularField[] = ["them", "sua", "xoa", "inAn", "xuatDuLieu"];
const ALL_PERM_FIELDS: PermField[] = [
  "xem",
  "them",
  "sua",
  "xoa",
  "inAn",
  "xuatDuLieu",
  "toanQuyen",
];

function cloneUserRows(items: UserPhanQuyenRow[]): UserPhanQuyenRow[] {
  return items.map((item) => ({
    ...item,
    roleDefaults: { ...item.roleDefaults },
  }));
}

function hasAllGranular(pq: PermissionValues): boolean {
  return (
    Boolean(pq.xem) &&
    Boolean(pq.them) &&
    Boolean(pq.sua) &&
    Boolean(pq.xoa) &&
    Boolean(pq.inAn) &&
    Boolean(pq.xuatDuLieu)
  );
}

function applyRowChange(
  pq: UserPhanQuyenRow,
  field: PermField,
  checked: boolean
): UserPhanQuyenRow {
  const next: UserPhanQuyenRow = {
    ...pq,
    roleDefaults: { ...pq.roleDefaults },
    isCustom: true,
  };

  if (field === "toanQuyen") {
    if (checked) {
      next.xem = true;
      next.them = true;
      next.sua = true;
      next.xoa = true;
      next.inAn = true;
      next.xuatDuLieu = true;
      next.toanQuyen = true;
    } else {
      next.toanQuyen = false;
    }
    return next;
  }

  if (field === "xem") {
    next.xem = checked;
    if (!checked) {
      next.them = false;
      next.sua = false;
      next.xoa = false;
      next.inAn = false;
      next.xuatDuLieu = false;
      next.toanQuyen = false;
    }
    return next;
  }

  const hadAllBefore = hasAllGranular(pq);
  next[field] = checked;

  if (checked) {
    next.xem = true;
    if (!hadAllBefore && hasAllGranular(next)) {
      next.toanQuyen = true;
    }
  } else {
    next.toanQuyen = false;
  }

  return next;
}

function TriStateCheckbox({
  checked,
  indeterminate = false,
  disabled = false,
  onChange,
  title,
  ariaLabel,
}: {
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  onChange: (nextChecked: boolean) => void;
  title?: string;
  ariaLabel?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current) {
      ref.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      onChange={() => onChange(!checked)}
      className="w-4 h-4 accent-primary-600 rounded border-slate-300 focus:ring-2 focus:ring-primary-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
    />
  );
}

export default function TabPhanQuyenTaiKhoan({
  initialUserId,
  onDirtyChange,
}: {
  initialUserId?: number | null;
  onDirtyChange?: (isDirty: boolean) => void;
}) {
  const router = useRouter();

  const [users, setUsers] = useState<UserListItem[]>([]);
  const [chucNangs, setChucNangs] = useState<ChucNang[]>([]);
  const [rows, setRows] = useState<UserPhanQuyenRow[]>([]);
  const [savedRows, setSavedRows] = useState<UserPhanQuyenRow[]>([]);

  const [selectedUserId, setSelectedUserId] = useState<number | null>(initialUserId ?? null);
  const [loadedUserId, setLoadedUserId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "custom">("all");

  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [isCopyMenuOpen, setIsCopyMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const copyMenuRef = useRef<HTMLDivElement>(null);
  const bypassNavGuardRef = useRef(false);

  const loadingPerms = Boolean(selectedUserId && loadedUserId !== selectedUserId);

  const selectedUser = useMemo(
    () => users.find((u) => u.id === selectedUserId) || null,
    [users, selectedUserId]
  );

  const isReadOnly = Boolean(selectedUser?.vaiTroRef?.laHeThong);

  const showToast = useCallback((msg: string, type: "success" | "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const initialUserIdRef = useRef<number | null | undefined>(initialUserId);

  useEffect(() => {
    let cancelled = false;
    async function loadInit() {
      try {
        const [resUsers, resCN] = await Promise.all([
          fetch("/api/users"),
          fetch("/api/chuc-nang"),
        ]);
        if (!resUsers.ok || !resCN.ok) throw new Error("Lỗi API tải dữ liệu ban đầu");
        const usersJson = await resUsers.json();
        const dataUsers: UserListItem[] = Array.isArray(usersJson?.data) ? usersJson.data : [];
        const dataCN: ChucNang[] = await resCN.json();

        if (cancelled) return;
        setUsers(dataUsers);
        setChucNangs(dataCN);

        if (dataUsers.length > 0) {
          const targetId = initialUserIdRef.current;
          const hasInitial = targetId && dataUsers.some((u) => u.id === targetId);
          if (hasInitial) {
            setSelectedUserId(targetId!);
          } else {
            const nonAdmin = dataUsers.find((u) => !u.vaiTroRef?.laHeThong);
            setSelectedUserId(nonAdmin ? nonAdmin.id : dataUsers[0].id);
          }
        }
      } catch (error) {
        console.error("Fetch user permissions init error:", error);
        if (!cancelled) {
          setInitError("Không thể tải danh sách tài khoản và chức năng. Vui lòng thử lại.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadInit();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!selectedUserId) return;
    let cancelled = false;

    async function loadUserPermissions(userId: number) {
      try {
        const res = await fetch(`/api/phan-quyen-tai-khoan?userId=${userId}`);
        if (!res.ok) throw new Error("Lỗi tải quyền của tài khoản");
        const json = await res.json();
        const perms: UserPhanQuyenRow[] = Array.isArray(json?.permissions) ? json.permissions : [];
        if (cancelled) return;
        setSavedRows(cloneUserRows(perms));
        setRows(cloneUserRows(perms));
      } catch (error) {
        console.error("Fetch user permissions error:", error);
        if (!cancelled) {
          setSavedRows([]);
          setRows([]);
        }
      } finally {
        if (!cancelled) setLoadedUserId(userId);
      }
    }

    void loadUserPermissions(selectedUserId);
    return () => {
      cancelled = true;
    };
  }, [selectedUserId]);

  useEffect(() => {
    if (!isCopyMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (copyMenuRef.current && !copyMenuRef.current.contains(e.target as Node)) {
        setIsCopyMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isCopyMenuOpen]);

  const { dirtyCount, dirtyRowIds, changedRows } = useMemo(() => {
    if (isReadOnly) {
      return {
        dirtyCount: 0,
        dirtyRowIds: new Set<number>(),
        changedRows: [] as UserPhanQuyenRow[],
      };
    }

    const savedMap = new Map<number, UserPhanQuyenRow>();
    for (const item of savedRows) {
      savedMap.set(item.chucNangId, item);
    }

    let count = 0;
    const rowSet = new Set<number>();
    const changed: UserPhanQuyenRow[] = [];

    for (const curr of rows) {
      const orig = savedMap.get(curr.chucNangId);
      if (!orig) continue;
      let rowDiffs = 0;
      for (const field of ALL_PERM_FIELDS) {
        if (Boolean(curr[field]) !== Boolean(orig[field])) {
          rowDiffs++;
        }
      }
      const modeChanged = Boolean(curr.isCustom) !== Boolean(orig.isCustom);
      if (rowDiffs > 0 || modeChanged) {
        count += rowDiffs > 0 ? rowDiffs : 1;
        rowSet.add(curr.chucNangId);
        changed.push(curr);
      }
    }

    return { dirtyCount: count, dirtyRowIds: rowSet, changedRows: changed };
  }, [rows, savedRows, isReadOnly]);

  const customRowCount = useMemo(
    () => rows.filter((r) => r.isCustom).length,
    [rows]
  );

  useEffect(() => {
    onDirtyChange?.(dirtyCount > 0);
  }, [dirtyCount, onDirtyChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  useEffect(() => {
    if (dirtyCount === 0) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirtyCount]);

  useEffect(() => {
    if (dirtyCount === 0) return;
    const handleDocClick = (e: MouseEvent) => {
      if (bypassNavGuardRef.current) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#") || anchor.target === "_blank") return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const targetUrl = new URL(anchor.href, window.location.origin);
      if (
        targetUrl.origin === window.location.origin &&
        targetUrl.pathname !== window.location.pathname
      ) {
        e.preventDefault();
        e.stopPropagation();
        setPendingAction({
          type: "navigate",
          href: `${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`,
        });
      }
    };

    document.addEventListener("click", handleDocClick, true);
    return () => document.removeEventListener("click", handleDocClick, true);
  }, [dirtyCount]);

  const rowMap = useMemo(() => {
    const map = new Map<number, UserPhanQuyenRow>();
    for (const r of rows) {
      map.set(r.chucNangId, r);
    }
    return map;
  }, [rows]);

  const groupedChucNangs = useMemo(() => {
    const map = new Map<string, ChucNang[]>();
    for (const cn of chucNangs) {
      const groupName = cn.nhom?.trim() || "Khác";
      const existing = map.get(groupName);
      if (existing) {
        existing.push(cn);
      } else {
        map.set(groupName, [cn]);
      }
    }
    return Array.from(map.entries());
  }, [chucNangs]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filterMode === "custom" && (u.soQuyenRieng ?? 0) === 0) return false;
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.hoTen.toLowerCase().includes(q) ||
        (u.vaiTroRef?.tenVaiTro || "").toLowerCase().includes(q)
      );
    });
  }, [users, search, filterMode]);

  const otherUsers = useMemo(
    () => users.filter((u) => u.id !== selectedUserId && !u.vaiTroRef?.laHeThong),
    [users, selectedUserId]
  );

  const handleCheckboxChange = (chucNangId: number, field: PermField, checked: boolean) => {
    if (isReadOnly) return;
    setRows((prev) =>
      prev.map((r) => (r.chucNangId === chucNangId ? applyRowChange(r, field, checked) : r))
    );
  };

  const handleColumnToggle = (field: GranularField, checked: boolean) => {
    if (isReadOnly || rows.length === 0) return;
    setRows((prev) => prev.map((r) => applyRowChange(r, field, checked)));
  };

  const handleGroupToggle = (groupItems: ChucNang[], checked: boolean) => {
    if (isReadOnly) return;
    const targetIds = new Set(groupItems.map((c) => c.id));
    setRows((prev) =>
      prev.map((r) => {
        if (!targetIds.has(r.chucNangId)) return r;
        return {
          ...r,
          xem: checked,
          them: checked,
          sua: checked,
          xoa: checked,
          inAn: checked,
          xuatDuLieu: checked,
          toanQuyen: checked,
          isCustom: true,
        };
      })
    );
  };

  const handleApplyPreset = (preset: "view_only" | "data_entry" | "full" | "clear") => {
    if (isReadOnly) return;
    setRows((prev) =>
      prev.map((r) => {
        switch (preset) {
          case "view_only":
            return {
              ...r,
              xem: true,
              them: false,
              sua: false,
              xoa: false,
              inAn: false,
              xuatDuLieu: false,
              toanQuyen: false,
              isCustom: true,
            };
          case "data_entry":
            return {
              ...r,
              xem: true,
              them: true,
              sua: true,
              xoa: false,
              inAn: false,
              xuatDuLieu: false,
              toanQuyen: false,
              isCustom: true,
            };
          case "full":
            return {
              ...r,
              xem: true,
              them: true,
              sua: true,
              xoa: true,
              inAn: true,
              xuatDuLieu: true,
              toanQuyen: true,
              isCustom: true,
            };
          case "clear":
            return {
              ...r,
              xem: false,
              them: false,
              sua: false,
              xoa: false,
              inAn: false,
              xuatDuLieu: false,
              toanQuyen: false,
              isCustom: true,
            };
        }
      })
    );
  };

  const handleResetRowToRole = (chucNangId: number) => {
    if (isReadOnly) return;
    setRows((prev) =>
      prev.map((r) => {
        if (r.chucNangId !== chucNangId) return r;
        return {
          ...r,
          ...r.roleDefaults,
          isCustom: false,
        };
      })
    );
  };

  const handleResetAllToRole = () => {
    if (isReadOnly) return;
    setRows((prev) =>
      prev.map((r) => ({
        ...r,
        ...r.roleDefaults,
        isCustom: false,
      }))
    );
    showToast("Đã đặt lại toàn bộ về quyền mặc định của vai trò. Bấm Lưu để áp dụng.", "success");
  };

  const handleCopyFromUser = async (sourceUser: UserListItem) => {
    if (isReadOnly || !selectedUserId) return;
    setIsCopyMenuOpen(false);
    setCopying(true);
    try {
      const res = await fetch(`/api/phan-quyen-tai-khoan?userId=${sourceUser.id}`);
      if (!res.ok) throw new Error("Không thể tải quyền của tài khoản nguồn");
      const json = await res.json();
      const sourceList: UserPhanQuyenRow[] = Array.isArray(json?.permissions)
        ? json.permissions
        : [];
      const sourceMap = new Map<number, UserPhanQuyenRow>();
      for (const item of sourceList) {
        sourceMap.set(item.chucNangId, item);
      }

      setRows((prev) =>
        prev.map((r) => {
          const src = sourceMap.get(r.chucNangId);
          if (!src) {
            return {
              ...r,
              xem: false,
              them: false,
              sua: false,
              xoa: false,
              inAn: false,
              xuatDuLieu: false,
              toanQuyen: false,
              isCustom: true,
            };
          }

          if (src.toanQuyen) {
            return {
              ...r,
              xem: true,
              them: true,
              sua: true,
              xoa: true,
              inAn: true,
              xuatDuLieu: true,
              toanQuyen: true,
              isCustom: true,
            };
          }

          const hasNonView = NON_VIEW_FIELDS.some((f) => Boolean(src[f]));
          const xem = Boolean(src.xem) || hasNonView;
          return {
            ...r,
            xem,
            them: Boolean(src.them),
            sua: Boolean(src.sua),
            xoa: Boolean(src.xoa),
            inAn: Boolean(src.inAn),
            xuatDuLieu: Boolean(src.xuatDuLieu),
            toanQuyen: false,
            isCustom: true,
          };
        })
      );
      showToast(
        `Đã sao chép quyền từ tài khoản "${sourceUser.hoTen}". Bấm Lưu để áp dụng.`,
        "success"
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Lỗi sao chép quyền";
      showToast(message, "error");
    } finally {
      setCopying(false);
    }
  };

  const handleSave = async (): Promise<boolean> => {
    if (!selectedUserId || isReadOnly || changedRows.length === 0) return false;
    setSaving(true);
    try {
      const payload = {
        userId: selectedUserId,
        updates: changedRows.map((r) => ({
          chucNangId: r.chucNangId,
          mode: r.isCustom ? "custom" : "reset_to_role",
          xem: r.xem,
          them: r.them,
          sua: r.sua,
          xoa: r.xoa,
          inAn: r.inAn,
          xuatDuLieu: r.xuatDuLieu,
          toanQuyen: r.toanQuyen,
        })),
      };

      const res = await fetch("/api/phan-quyen-tai-khoan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.error || "Lưu phân quyền tài khoản thất bại");
      }

      setSavedRows(cloneUserRows(rows));
      setUsers((prev) =>
        prev.map((u) =>
          u.id === selectedUserId
            ? { ...u, soQuyenRieng: json.customCount ?? customRowCount }
            : u
        )
      );
      showToast("Lưu phân quyền riêng cho tài khoản thành công!", "success");
      return true;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Lỗi hệ thống";
      showToast(message, "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleUndo = () => {
    if (isReadOnly || dirtyCount === 0) return;
    setRows(cloneUserRows(savedRows));
    setToast(null);
  };

  const handleSelectUser = (userId: number) => {
    if (userId === selectedUserId) return;
    if (dirtyCount > 0) {
      setPendingAction({ type: "switch_user", userId });
      return;
    }
    setIsCopyMenuOpen(false);
    setSelectedUserId(userId);
  };

  const executePendingAction = (action: PendingAction) => {
    if (action.type === "switch_user") {
      setIsCopyMenuOpen(false);
      setSelectedUserId(action.userId);
    } else if (action.type === "navigate") {
      bypassNavGuardRef.current = true;
      onDirtyChange?.(false);
      router.push(action.href);
    }
  };

  const handleDiscardAndProceed = () => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    setRows(cloneUserRows(savedRows));
    executePendingAction(action);
  };

  const handleSaveAndProceed = async () => {
    if (!pendingAction) return;
    const action = pendingAction;
    const ok = await handleSave();
    if (ok) {
      setPendingAction(null);
      executePendingAction(action);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin text-primary-600 w-8 h-8" />
      </div>
    );
  }

  if (initError) {
    return <div className="p-8 text-center text-red-500 font-medium">{initError}</div>;
  }

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:h-[calc(100vh-255px)] lg:min-h-[500px]">
      {/* KHUNG TRÁI: DANH SÁCH TÀI KHOẢN */}
      <aside className="w-full lg:w-[300px] lg:shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
        <div className="p-3 border-b border-slate-200 bg-slate-50/80 shrink-0 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên, email, vai trò..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterMode("all")}
              className={clsx(
                "flex-1 py-1.5 px-2.5 rounded-lg text-xs font-medium transition cursor-pointer",
                filterMode === "all"
                  ? "bg-primary-600 text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              )}
            >
              Tất cả ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("custom")}
              className={clsx(
                "flex-1 py-1.5 px-2.5 rounded-lg text-xs font-medium transition cursor-pointer",
                filterMode === "custom"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
              )}
            >
              Có quyền riêng ({users.filter((u) => (u.soQuyenRieng ?? 0) > 0).length})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-2 custom-scrollbar max-h-[280px] lg:max-h-none">
          {filteredUsers.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              Không có tài khoản nào phù hợp.
            </div>
          ) : (
            filteredUsers.map((u) => {
              const isSelected = u.id === selectedUserId;
              const isSystem = Boolean(u.vaiTroRef?.laHeThong);
              const customCount = u.soQuyenRieng ?? 0;

              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handleSelectUser(u.id)}
                  className={clsx(
                    "w-full text-left p-3 rounded-xl border transition-all cursor-pointer relative",
                    isSelected
                      ? "bg-primary-50 border-primary-500 ring-1 ring-primary-500 shadow-xs"
                      : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p
                        className={clsx(
                          "font-semibold text-sm leading-snug truncate",
                          isSelected ? "text-primary-700" : "text-slate-800"
                        )}
                      >
                        {u.hoTen}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{u.email}</p>
                    </div>
                    {isSystem && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-medium shrink-0">
                        <Lock className="w-3 h-3" />
                        Hệ thống
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2 text-xs flex-wrap">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                      {u.vaiTroRef?.tenVaiTro || (u.vaiTro === "admin" ? "Admin" : "Chưa gán vai trò")}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {!isSystem && customCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-semibold">
                          <SlidersHorizontal className="w-3 h-3" />
                          {customCount} riêng
                        </span>
                      )}
                      {isSelected && dirtyCount > 0 && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-semibold">
                          Chưa lưu ({dirtyCount})
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* KHUNG PHẢI: MA TRẬN PHÂN QUYỀN RIÊNG THEO TÀI KHOẢN */}
      <section className="flex-1 min-w-0 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
        <div className="shrink-0 border-b border-slate-200 bg-white">
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <UserIcon className="w-4 h-4 text-primary-600 shrink-0" />
                <h2 className="text-base font-bold text-slate-800 truncate">
                  {selectedUser ? `${selectedUser.hoTen} (${selectedUser.email})` : "Chọn tài khoản"}
                </h2>
                {selectedUser && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
                    Vai trò gốc: {selectedUser.vaiTroRef?.tenVaiTro || "Chưa gán"}
                  </span>
                )}
                {selectedUser && !isReadOnly && (
                  <span
                    className={clsx(
                      "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold",
                      customRowCount > 0
                        ? "bg-indigo-100 text-indigo-700"
                        : "bg-slate-100 text-slate-500"
                    )}
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    {customRowCount > 0
                      ? `${customRowCount} chức năng tùy chỉnh riêng`
                      : "Đang dùng toàn bộ quyền theo vai trò"}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Chức năng tùy chỉnh riêng sẽ ghi đè quyền mặc định của vai trò chỉ đối với tài khoản này, không ảnh hưởng tới các tài khoản khác cùng loại.
              </p>
            </div>

            {isReadOnly && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Tài khoản Quản trị viên hệ thống — Toàn quyền mặc định
              </div>
            )}
          </div>

          {/* Hàng nút chọn nhanh */}
          <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-1">
              Chọn nhanh:
            </span>

            <button
              type="button"
              disabled={isReadOnly || loadingPerms || rows.length === 0}
              onClick={() => handleApplyPreset("view_only")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Eye className="w-3.5 h-3.5 text-sky-600" />
              Chỉ xem
            </button>

            <button
              type="button"
              disabled={isReadOnly || loadingPerms || rows.length === 0}
              onClick={() => handleApplyPreset("data_entry")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <PenLine className="w-3.5 h-3.5 text-primary-600" />
              Nhập liệu
            </button>

            <button
              type="button"
              disabled={isReadOnly || loadingPerms || rows.length === 0}
              onClick={() => handleApplyPreset("full")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
              Toàn quyền
            </button>

            <button
              type="button"
              disabled={isReadOnly || loadingPerms || rows.length === 0}
              onClick={() => handleApplyPreset("clear")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-300 hover:border-red-300 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <XCircle className="w-3.5 h-3.5 text-red-500" />
              Bỏ chọn hết
            </button>

            <div className="h-5 w-px bg-slate-200 mx-0.5 hidden sm:block" />

            <button
              type="button"
              disabled={isReadOnly || loadingPerms || customRowCount === 0}
              onClick={handleResetAllToRole}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              title="Xóa toàn bộ tùy chỉnh riêng để tài khoản dùng lại quyền mặc định của vai trò"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Khôi phục mặc định vai trò
            </button>

            {/* Dropdown Sao chép từ tài khoản khác */}
            <div className="relative" ref={copyMenuRef}>
              <button
                type="button"
                disabled={isReadOnly || loadingPerms || copying || otherUsers.length === 0}
                onClick={() => setIsCopyMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {copying ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-600" />
                )}
                Sao chép từ tài khoản khác
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isCopyMenuOpen && (
                <div className="absolute left-0 mt-1.5 w-72 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-30">
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    Chọn tài khoản nguồn để sao chép
                  </div>
                  <div className="max-h-60 overflow-y-auto py-1">
                    {otherUsers.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleCopyFromUser(u)}
                        className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-primary-50 hover:text-primary-700 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-medium">{u.hoTen}</div>
                          <div className="truncate text-xs text-slate-400">{u.email}</div>
                        </div>
                        <span className="text-[11px] text-slate-500 shrink-0">
                          {u.vaiTroRef?.tenVaiTro || "N/A"}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bảng ma trận */}
        <div className="flex-1 min-h-0 overflow-auto relative">
          {!selectedUser ? (
            <div className="h-full min-h-[260px] flex items-center justify-center text-slate-400 text-sm">
              Chọn một tài khoản ở danh sách bên trái để xem và chỉnh sửa quyền.
            </div>
          ) : loadingPerms ? (
            <div className="h-full min-h-[260px] flex items-center justify-center text-slate-500 gap-2 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-primary-600" />
              Đang tải phân quyền tài khoản...
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-100 border-b border-slate-200 shadow-xs">
                <tr className="text-xs font-semibold text-slate-700 uppercase">
                  <th className="px-4 py-3 min-w-[210px] border-r border-slate-200 bg-slate-100">
                    Chức năng
                  </th>
                  {GRANULAR_COLUMNS.map((col) => {
                    const checkedCount = rows.filter((pq) => Boolean(pq[col.key])).length;
                    const allChecked = rows.length > 0 && checkedCount === rows.length;
                    const isIndeterminate = checkedCount > 0 && checkedCount < rows.length;

                    return (
                      <th key={col.key} className="px-3 py-2.5 text-center w-20 bg-slate-100">
                        <div className="flex flex-col items-center gap-1.5">
                          <span>{col.label}</span>
                          <TriStateCheckbox
                            checked={allChecked}
                            indeterminate={isIndeterminate}
                            disabled={isReadOnly || rows.length === 0}
                            onChange={(nextChecked) => handleColumnToggle(col.key, nextChecked)}
                            title={`Tick / bỏ tick toàn bộ cột ${col.label}`}
                            ariaLabel={`Chọn tất cả cột ${col.label}`}
                          />
                        </div>
                      </th>
                    );
                  })}
                  <th className="px-3 py-2.5 text-center w-24 border-l border-slate-200 bg-slate-200/70">
                    <div className="flex items-center justify-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-primary-600" />
                      <span>Toàn quyền</span>
                    </div>
                  </th>
                  <th className="px-3 py-2.5 text-center w-36 border-l border-slate-200 bg-slate-100">
                    Nguồn quyền
                  </th>
                </tr>
              </thead>
              <tbody>
                {groupedChucNangs.map(([groupName, groupItems]) => {
                  const groupRows = groupItems
                    .map((cn) => rowMap.get(cn.id))
                    .filter((pq): pq is UserPhanQuyenRow => Boolean(pq));

                  const totalGroupBoxes = groupRows.length * ALL_PERM_FIELDS.length;
                  let checkedGroupBoxes = 0;
                  for (const pq of groupRows) {
                    for (const f of ALL_PERM_FIELDS) {
                      if (pq[f]) checkedGroupBoxes++;
                    }
                  }

                  const groupAllChecked =
                    totalGroupBoxes > 0 && checkedGroupBoxes === totalGroupBoxes;
                  const groupIndeterminate =
                    checkedGroupBoxes > 0 && checkedGroupBoxes < totalGroupBoxes;

                  return (
                    <React.Fragment key={groupName}>
                      <tr className="bg-slate-100/80 border-y border-slate-200">
                        <td colSpan={9} className="px-4 py-2">
                          <div className="flex items-center justify-between">
                            <label
                              className={clsx(
                                "inline-flex items-center gap-2.5 mb-0 select-none text-sm font-bold text-slate-800",
                                isReadOnly || groupRows.length === 0
                                  ? "cursor-not-allowed opacity-75"
                                  : "cursor-pointer"
                              )}
                            >
                              <TriStateCheckbox
                                checked={groupAllChecked}
                                indeterminate={groupIndeterminate}
                                disabled={isReadOnly || groupRows.length === 0}
                                onChange={(nextChecked) => handleGroupToggle(groupItems, nextChecked)}
                                title={`Tick / bỏ tick toàn bộ quyền nhóm ${groupName}`}
                                ariaLabel={`Chọn tất cả nhóm ${groupName}`}
                              />
                              <span>{groupName}</span>
                            </label>
                            <span className="text-xs font-normal text-slate-500">
                              {groupItems.length} chức năng
                            </span>
                          </div>
                        </td>
                      </tr>

                      {groupItems.map((cn) => {
                        const pq = rowMap.get(cn.id);
                        const isRowDirty = dirtyRowIds.has(cn.id);
                        const rowDisabled = isReadOnly || !pq;

                        return (
                          <tr
                            key={cn.id}
                            className={clsx(
                              "border-b border-slate-100 transition-colors",
                              isRowDirty
                                ? "bg-amber-50/40"
                                : pq?.isCustom
                                  ? "bg-indigo-50/25 hover:bg-indigo-50/40"
                                  : "hover:bg-slate-50/70"
                            )}
                          >
                            <td className="px-4 py-2.5 text-sm font-medium text-slate-700 border-r border-slate-200">
                              <div className="flex items-center gap-2">
                                {isRowDirty && (
                                  <span
                                    className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"
                                    title="Dòng có thay đổi chưa lưu"
                                  />
                                )}
                                <span>{cn.tenChucNang}</span>
                              </div>
                            </td>

                            {GRANULAR_COLUMNS.map((col) => (
                              <td key={col.key} className="px-3 py-2.5 text-center">
                                <input
                                  type="checkbox"
                                  className="w-4 h-4 accent-primary-600 rounded border-slate-300 focus:ring-2 focus:ring-primary-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                                  checked={Boolean(pq?.[col.key])}
                                  onChange={(e) =>
                                    handleCheckboxChange(cn.id, col.key, e.target.checked)
                                  }
                                  disabled={rowDisabled}
                                  aria-label={`${cn.tenChucNang} - ${col.label}`}
                                />
                              </td>
                            ))}

                            <td className="px-3 py-2.5 text-center border-l border-slate-200 bg-slate-50/70">
                              <input
                                type="checkbox"
                                className="w-4 h-4 accent-primary-600 rounded border-slate-300 focus:ring-2 focus:ring-primary-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                                checked={Boolean(pq?.toanQuyen)}
                                onChange={(e) =>
                                  handleCheckboxChange(cn.id, "toanQuyen", e.target.checked)
                                }
                                disabled={rowDisabled}
                                aria-label={`${cn.tenChucNang} - Toàn quyền`}
                              />
                            </td>

                            <td className="px-3 py-2.5 text-center border-l border-slate-200">
                              {isReadOnly ? (
                                <span className="text-[11px] font-medium text-amber-700">
                                  Hệ thống
                                </span>
                              ) : pq?.isCustom ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-semibold">
                                    Tùy chỉnh
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleResetRowToRole(cn.id)}
                                    className="p-1 text-slate-400 hover:text-indigo-700 hover:bg-indigo-50 rounded transition cursor-pointer"
                                    title="Khôi phục dòng này về mặc định vai trò"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-slate-400">Theo vai trò</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* THANH LƯU DÍNH ĐÁY */}
        <div
          className={clsx(
            "sticky bottom-0 z-20 shrink-0 border-t px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors",
            dirtyCount > 0
              ? "bg-amber-50/95 border-amber-200"
              : "bg-slate-50 border-slate-200"
          )}
        >
          <div className="flex items-center gap-3 text-sm min-h-[24px]">
            {isReadOnly ? (
              <span className="text-amber-800 font-medium flex items-center gap-1.5 text-xs sm:text-sm">
                <Lock className="w-4 h-4 shrink-0" />
                Tài khoản Quản trị viên hệ thống không cho phép chỉnh sửa phân quyền.
              </span>
            ) : dirtyCount > 0 ? (
              <span className="inline-flex items-center gap-2 font-semibold text-amber-800">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                Có {dirtyCount} thay đổi chưa lưu
              </span>
            ) : toast ? (
              <span
                className={clsx(
                  "font-medium",
                  toast.type === "success" ? "text-emerald-600" : "text-red-600"
                )}
              >
                {toast.msg}
              </span>
            ) : (
              <span className="text-slate-500 text-xs sm:text-sm">
                Đã đồng bộ với hệ thống (0 thay đổi chưa lưu)
              </span>
            )}
          </div>

          {!isReadOnly && (
            <div className="flex items-center gap-2.5">
              {toast && dirtyCount > 0 && (
                <span
                  className={clsx(
                    "text-xs font-medium",
                    toast.type === "success" ? "text-emerald-600" : "text-red-600"
                  )}
                >
                  {toast.msg}
                </span>
              )}

              <button
                type="button"
                onClick={handleUndo}
                disabled={dirtyCount === 0 || saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-sm font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RotateCcw className="w-4 h-4" />
                Hoàn tác
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={dirtyCount === 0 || saving}
                className="inline-flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Lưu thay đổi
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Modal cảnh báo chưa lưu */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            onClick={() => setPendingAction(null)}
          />
          <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md p-6 border border-slate-200">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-full bg-amber-100 text-amber-600 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-800">
                  Cảnh báo thay đổi chưa lưu
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Phân quyền của tài khoản{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedUser?.hoTen}
                  </span>{" "}
                  đang có{" "}
                  <span className="font-semibold text-amber-700">
                    {dirtyCount} thay đổi chưa lưu
                  </span>
                  . Bạn muốn xử lý thế nào trước khi tiếp tục?
                </p>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 mt-6 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Ở lại
              </button>
              <button
                type="button"
                onClick={handleDiscardAndProceed}
                className="px-3.5 py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer"
              >
                Bỏ thay đổi
              </button>
              {!isReadOnly && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSaveAndProceed}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Lưu & Tiếp tục
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
