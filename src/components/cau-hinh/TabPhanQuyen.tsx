"use client";
import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  Plus,
  Save,
  Users,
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
} from "lucide-react";
import clsx from "clsx";
import FormModal from "@/components/ui/FormModal";

interface VaiTro {
  id: number;
  tenVaiTro: string;
  moTa: string | null;
  laHeThong: boolean;
  soNguoiDung?: number;
}

interface ChucNang {
  id: number;
  maChucNang: string;
  tenChucNang: string;
  nhom: string | null;
  thuTu: number;
}

interface PhanQuyen {
  id?: number;
  vaiTroId: number;
  chucNangId: number;
  xem: boolean;
  them: boolean;
  sua: boolean;
  xoa: boolean;
  inAn: boolean;
  xuatDuLieu: boolean;
  toanQuyen: boolean;
}

type GranularField = "xem" | "them" | "sua" | "xoa" | "inAn" | "xuatDuLieu";
type PermField = GranularField | "toanQuyen";

type PendingAction =
  | { type: "switch_role"; roleId: number }
  | { type: "create_role" }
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

function clonePermissions(items: PhanQuyen[]): PhanQuyen[] {
  return items.map((item) => ({ ...item }));
}

function hasAllGranular(pq: PhanQuyen): boolean {
  return (
    Boolean(pq.xem) &&
    Boolean(pq.them) &&
    Boolean(pq.sua) &&
    Boolean(pq.xoa) &&
    Boolean(pq.inAn) &&
    Boolean(pq.xuatDuLieu)
  );
}

/**
 * Áp dụng thay đổi 1 ô quyền trên 1 dòng kèm tự động ràng buộc:
 * - Tick Thêm/Sửa/Xóa/In ấn/Xuất DL -> tự tick Xem.
 * - Bỏ Xem -> tự bỏ cả 5 quyền còn lại và Toàn quyền.
 * - Tick Toàn quyền -> tick hết. Bỏ Toàn quyền -> giữ nguyên các ô khác.
 */
function applyRowChange(pq: PhanQuyen, field: PermField, checked: boolean): PhanQuyen {
  const next: PhanQuyen = { ...pq };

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

export default function TabPhanQuyen({
  onDirtyChange,
}: {
  onDirtyChange?: (isDirty: boolean) => void;
}) {
  const router = useRouter();

  const [vaiTros, setVaiTros] = useState<VaiTro[]>([]);
  const [chucNangs, setChucNangs] = useState<ChucNang[]>([]);
  const [phanQuyens, setPhanQuyens] = useState<PhanQuyen[]>([]);
  const [savedPhanQuyens, setSavedPhanQuyens] = useState<PhanQuyen[]>([]);

  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingPerms, setLoadingPerms] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copying, setCopying] = useState(false);
  const [isCopyMenuOpen, setIsCopyMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  // Modal tạo vai trò
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [isCreatingRole, setIsCreatingRole] = useState(false);

  // Hộp xác nhận cảnh báo khi rời trang / đổi vai trò chưa lưu
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const copyMenuRef = useRef<HTMLDivElement>(null);
  const bypassNavGuardRef = useRef(false);

  const selectedRole = useMemo(
    () => vaiTros.find((v) => v.id === selectedRoleId) || null,
    [vaiTros, selectedRoleId]
  );
  const isReadOnly = selectedRole?.laHeThong === true;

  const showToast = useCallback((msg: string, type: "success" | "error") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const fetchInitData = useCallback(async () => {
    setLoading(true);
    setInitError(null);
    try {
      const [resVT, resCN] = await Promise.all([
        fetch("/api/vai-tro"),
        fetch("/api/chuc-nang"),
      ]);
      if (!resVT.ok || !resCN.ok) throw new Error("Lỗi API tải dữ liệu ban đầu");
      const dataVT: VaiTro[] = await resVT.json();
      const dataCN: ChucNang[] = await resCN.json();

      setVaiTros(dataVT);
      setChucNangs(dataCN);

      if (dataVT.length > 0) {
        const nonAdmin = dataVT.find((v) => !v.laHeThong);
        setSelectedRoleId(nonAdmin ? nonAdmin.id : dataVT[0].id);
      }
    } catch (error) {
      console.error("Fetch init data error:", error);
      setInitError("Không thể tải cấu hình phân quyền. Vui lòng thử lại.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchPhanQuyen = useCallback(async (vaiTroId: number) => {
    setLoadingPerms(true);
    try {
      const res = await fetch(`/api/phan-quyen?vaiTroId=${vaiTroId}`);
      if (!res.ok) throw new Error("Lỗi tải quyền của vai trò");
      const data: PhanQuyen[] = await res.json();
      setSavedPhanQuyens(clonePermissions(data));
      setPhanQuyens(clonePermissions(data));
    } catch (error) {
      console.error("Fetch phan quyen error:", error);
      setSavedPhanQuyens([]);
      setPhanQuyens([]);
    } finally {
      setLoadingPerms(false);
    }
  }, []);

  useEffect(() => {
    fetchInitData();
  }, [fetchInitData]);

  useEffect(() => {
    setIsCopyMenuOpen(false);
    if (selectedRoleId) {
      fetchPhanQuyen(selectedRoleId);
    } else {
      setSavedPhanQuyens([]);
      setPhanQuyens([]);
    }
  }, [selectedRoleId, fetchPhanQuyen]);

  // Đóng dropdown "Sao chép từ vai trò khác" khi click ra ngoài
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

  // Tính số thay đổi chưa lưu và danh sách dòng đã thay đổi
  const { dirtyCount, dirtyRowIds, changedRows } = useMemo(() => {
    if (isReadOnly) {
      return { dirtyCount: 0, dirtyRowIds: new Set<number>(), changedRows: [] as PhanQuyen[] };
    }
    const savedMap = new Map<number, PhanQuyen>();
    for (const item of savedPhanQuyens) {
      savedMap.set(item.chucNangId, item);
    }

    let count = 0;
    const rowSet = new Set<number>();
    const rows: PhanQuyen[] = [];

    for (const curr of phanQuyens) {
      const orig = savedMap.get(curr.chucNangId);
      if (!orig) continue;
      let rowDirty = false;
      for (const field of ALL_PERM_FIELDS) {
        if (Boolean(curr[field]) !== Boolean(orig[field])) {
          count++;
          rowDirty = true;
        }
      }
      if (rowDirty) {
        rowSet.add(curr.chucNangId);
        rows.push(curr);
      }
    }

    return { dirtyCount: count, dirtyRowIds: rowSet, changedRows: rows };
  }, [phanQuyens, savedPhanQuyens, isReadOnly]);

  // Báo trạng thái dirty lên CauHinhPage (chặn chuyển tab khi chưa lưu)
  useEffect(() => {
    onDirtyChange?.(dirtyCount > 0);
  }, [dirtyCount, onDirtyChange]);

  useEffect(() => {
    return () => {
      onDirtyChange?.(false);
    };
  }, [onDirtyChange]);

  // Cảnh báo khi đóng tab / tải lại trình duyệt (F5) nếu còn thay đổi chưa lưu
  useEffect(() => {
    if (dirtyCount === 0) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirtyCount]);

  // Cảnh báo khi bấm Link điều hướng (Sidebar, Breadcrumb...) rời khỏi trang hiện tại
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
      if (targetUrl.origin === window.location.origin && targetUrl.pathname !== window.location.pathname) {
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

  const phanQuyenMap = useMemo(() => {
    const map = new Map<number, PhanQuyen>();
    for (const pq of phanQuyens) {
      map.set(pq.chucNangId, pq);
    }
    return map;
  }, [phanQuyens]);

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

  const editableRows = useMemo(() => phanQuyens, [phanQuyens]);

  // Thao tác tick từng ô
  const handleCheckboxChange = (chucNangId: number, field: PermField, checked: boolean) => {
    if (isReadOnly) return;
    setPhanQuyens((prev) =>
      prev.map((pq) => (pq.chucNangId === chucNangId ? applyRowChange(pq, field, checked) : pq))
    );
  };

  // Tick/bỏ tick cả cột (Xem, Thêm, Sửa, Xóa, In ấn, Xuất DL)
  const handleColumnToggle = (field: GranularField, checked: boolean) => {
    if (isReadOnly || editableRows.length === 0) return;
    setPhanQuyens((prev) => prev.map((pq) => applyRowChange(pq, field, checked)));
  };

  // Tick/bỏ tick cả nhóm chức năng
  const handleGroupToggle = (groupItems: ChucNang[], checked: boolean) => {
    if (isReadOnly) return;
    const targetIds = new Set(groupItems.map((c) => c.id));
    setPhanQuyens((prev) =>
      prev.map((pq) => {
        if (!targetIds.has(pq.chucNangId)) return pq;
        return {
          ...pq,
          xem: checked,
          them: checked,
          sua: checked,
          xoa: checked,
          inAn: checked,
          xuatDuLieu: checked,
          toanQuyen: checked,
        };
      })
    );
  };

  // Các nút chọn nhanh theo mẫu
  const handleApplyPreset = (preset: "view_only" | "data_entry" | "full" | "clear") => {
    if (isReadOnly) return;
    setPhanQuyens((prev) =>
      prev.map((pq) => {
        switch (preset) {
          case "view_only":
            return {
              ...pq,
              xem: true,
              them: false,
              sua: false,
              xoa: false,
              inAn: false,
              xuatDuLieu: false,
              toanQuyen: false,
            };
          case "data_entry":
            return {
              ...pq,
              xem: true,
              them: true,
              sua: true,
              xoa: false,
              inAn: false,
              xuatDuLieu: false,
              toanQuyen: false,
            };
          case "full":
            return {
              ...pq,
              xem: true,
              them: true,
              sua: true,
              xoa: true,
              inAn: true,
              xuatDuLieu: true,
              toanQuyen: true,
            };
          case "clear":
            return {
              ...pq,
              xem: false,
              them: false,
              sua: false,
              xoa: false,
              inAn: false,
              xuatDuLieu: false,
              toanQuyen: false,
            };
        }
      })
    );
  };

  // Sao chép quyền từ vai trò khác (chỉ áp lên màn hình, chưa lưu)
  const handleCopyFromRole = async (sourceRole: VaiTro) => {
    if (isReadOnly || !selectedRoleId) return;
    setIsCopyMenuOpen(false);
    setCopying(true);
    try {
      const res = await fetch(`/api/phan-quyen?vaiTroId=${sourceRole.id}`);
      if (!res.ok) throw new Error("Không thể tải phân quyền của vai trò nguồn");
      const sourceList: PhanQuyen[] = await res.json();
      const sourceMap = new Map<number, PhanQuyen>();
      for (const item of sourceList) {
        sourceMap.set(item.chucNangId, item);
      }

      setPhanQuyens((prev) =>
        prev.map((pq) => {
          const src = sourceMap.get(pq.chucNangId);
          if (!src) {
            return {
              ...pq,
              xem: false,
              them: false,
              sua: false,
              xoa: false,
              inAn: false,
              xuatDuLieu: false,
              toanQuyen: false,
            };
          }

          if (src.toanQuyen) {
            return {
              ...pq,
              xem: true,
              them: true,
              sua: true,
              xoa: true,
              inAn: true,
              xuatDuLieu: true,
              toanQuyen: true,
            };
          }

          const hasNonView = NON_VIEW_FIELDS.some((f) => Boolean(src[f]));
          const xem = Boolean(src.xem) || hasNonView;
          return {
            ...pq,
            xem,
            them: Boolean(src.them),
            sua: Boolean(src.sua),
            xoa: Boolean(src.xoa),
            inAn: Boolean(src.inAn),
            xuatDuLieu: Boolean(src.xuatDuLieu),
            toanQuyen: false,
          };
        })
      );
      showToast(`Đã sao chép quyền từ "${sourceRole.tenVaiTro}". Bấm Lưu để áp dụng.`, "success");
    } catch (error: any) {
      showToast(error.message || "Lỗi khi sao chép phân quyền", "error");
    } finally {
      setCopying(false);
    }
  };

  // Lưu thay đổi qua PATCH /api/phan-quyen
  const handleSave = async (): Promise<boolean> => {
    if (!selectedRoleId || isReadOnly || changedRows.length === 0) return false;
    setSaving(true);
    try {
      const res = await fetch("/api/phan-quyen", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changedRows),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Lưu thất bại");
      }
      setSavedPhanQuyens(clonePermissions(phanQuyens));
      showToast("Lưu phân quyền thành công!", "success");
      return true;
    } catch (error: any) {
      showToast(error.message || "Lỗi hệ thống", "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  // Hoàn tác về trạng thái đã lưu
  const handleUndo = () => {
    if (isReadOnly || dirtyCount === 0) return;
    setPhanQuyens(clonePermissions(savedPhanQuyens));
    setToast(null);
  };

  // Đổi vai trò có kiểm tra thay đổi chưa lưu
  const handleSelectRole = (roleId: number) => {
    if (roleId === selectedRoleId) return;
    if (dirtyCount > 0) {
      setPendingAction({ type: "switch_role", roleId });
      return;
    }
    setSelectedRoleId(roleId);
  };

  const handleOpenCreateModal = () => {
    if (dirtyCount > 0) {
      setPendingAction({ type: "create_role" });
      return;
    }
    setIsModalOpen(true);
  };

  const executePendingAction = (action: PendingAction) => {
    if (action.type === "switch_role") {
      setSelectedRoleId(action.roleId);
    } else if (action.type === "create_role") {
      setIsModalOpen(true);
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
    setPhanQuyens(clonePermissions(savedPhanQuyens));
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

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    setIsCreatingRole(true);
    try {
      const res = await fetch("/api/vai-tro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenVaiTro: newRoleName.trim(), moTa: newRoleDesc.trim() || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setVaiTros((prev) => [...prev, { ...data, soNguoiDung: data.soNguoiDung ?? 0 }]);
      setSelectedRoleId(data.id);
      setIsModalOpen(false);
      setNewRoleName("");
      setNewRoleDesc("");
      showToast("Tạo vai trò thành công", "success");
    } catch (error: any) {
      showToast(error.message || "Lỗi tạo vai trò", "error");
    } finally {
      setIsCreatingRole(false);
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

  const otherRoles = vaiTros.filter((v) => v.id !== selectedRoleId);

  return (
    <div className="flex flex-col lg:flex-row gap-4 lg:h-[calc(100vh-255px)] lg:min-h-[500px]">
      {/* KHUNG TRÁI (~280px): DANH SÁCH VAI TRÒ DẠNG THẺ */}
      <aside className="w-full lg:w-[280px] lg:shrink-0 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
        <div className="p-3 border-b border-slate-200 bg-slate-50/80 shrink-0">
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2.5 rounded-lg font-medium text-sm transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Tạo vai trò mới
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-2 custom-scrollbar max-h-[280px] lg:max-h-none">
          {vaiTros.map((role) => {
            const isSelected = role.id === selectedRoleId;
            const userCount = role.soNguoiDung ?? 0;

            return (
              <button
                key={role.id}
                type="button"
                onClick={() => handleSelectRole(role.id)}
                className={clsx(
                  "w-full text-left p-3 rounded-xl border transition-all cursor-pointer group relative",
                  isSelected
                    ? "bg-primary-50 border-primary-500 ring-1 ring-primary-500 shadow-xs"
                    : "bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={clsx(
                      "font-semibold text-sm leading-snug break-words",
                      isSelected ? "text-primary-700" : "text-slate-800"
                    )}
                  >
                    {role.tenVaiTro}
                  </span>
                  {role.laHeThong && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[11px] font-medium shrink-0">
                      <Lock className="w-3 h-3" />
                      Hệ thống
                    </span>
                  )}
                </div>

                {role.moTa && (
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{role.moTa}</p>
                )}

                <div className="mt-2 flex items-center justify-between text-xs">
                  <span
                    className={clsx(
                      "inline-flex items-center gap-1.5 font-medium",
                      isSelected ? "text-primary-600" : "text-slate-500"
                    )}
                  >
                    <Users className="w-3.5 h-3.5" />
                    {userCount} người
                  </span>
                  {isSelected && dirtyCount > 0 && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[11px] font-semibold">
                      Chưa lưu ({dirtyCount})
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* KHUNG PHẢI: MA TRẬN QUYỀN CỦA VAI TRÒ ĐANG CHỌN */}
      <section className="flex-1 min-w-0 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
        {/* Header thông tin vai trò + Nút chọn nhanh theo mẫu */}
        <div className="shrink-0 border-b border-slate-200 bg-white">
          <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-slate-800 truncate">
                  {selectedRole?.tenVaiTro || "Chọn vai trò"}
                </h2>
                {selectedRole && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                    <Users className="w-3.5 h-3.5" />
                    {selectedRole.soNguoiDung ?? 0} người
                  </span>
                )}
              </div>
              {selectedRole?.moTa && (
                <p className="text-xs text-slate-500 mt-0.5">{selectedRole.moTa}</p>
              )}
            </div>

            {isReadOnly && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                Vai trò hệ thống — Toàn bộ checkbox đã được khóa
              </div>
            )}
          </div>

          {/* Hàng nút chọn nhanh theo mẫu */}
          <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-1">
              Chọn nhanh:
            </span>

            <button
              type="button"
              disabled={isReadOnly || loadingPerms || editableRows.length === 0}
              onClick={() => handleApplyPreset("view_only")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Eye className="w-3.5 h-3.5 text-sky-600" />
              Chỉ xem
            </button>

            <button
              type="button"
              disabled={isReadOnly || loadingPerms || editableRows.length === 0}
              onClick={() => handleApplyPreset("data_entry")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <PenLine className="w-3.5 h-3.5 text-primary-600" />
              Nhập liệu
            </button>

            <button
              type="button"
              disabled={isReadOnly || loadingPerms || editableRows.length === 0}
              onClick={() => handleApplyPreset("full")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
              Toàn quyền
            </button>

            <button
              type="button"
              disabled={isReadOnly || loadingPerms || editableRows.length === 0}
              onClick={() => handleApplyPreset("clear")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-300 hover:border-red-300 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <XCircle className="w-3.5 h-3.5 text-red-500" />
              Bỏ chọn hết
            </button>

            <div className="h-5 w-px bg-slate-200 mx-0.5 hidden sm:block" />

            {/* Dropdown Sao chép từ vai trò khác */}
            <div className="relative" ref={copyMenuRef}>
              <button
                type="button"
                disabled={isReadOnly || loadingPerms || copying || otherRoles.length === 0}
                onClick={() => setIsCopyMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-lg text-xs font-medium transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {copying ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-primary-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-600" />
                )}
                Sao chép từ vai trò khác
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {isCopyMenuOpen && (
                <div className="absolute left-0 mt-1.5 w-64 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-30">
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    Chọn vai trò nguồn để sao chép
                  </div>
                  <div className="max-h-60 overflow-y-auto py-1">
                    {otherRoles.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleCopyFromRole(r)}
                        className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-primary-50 hover:text-primary-700 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                      >
                        <span className="truncate font-medium">{r.tenVaiTro}</span>
                        <span className="text-xs text-slate-400 shrink-0">
                          {r.laHeThong ? "Hệ thống" : `${r.soNguoiDung ?? 0} người`}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Vùng bảng ma trận phân quyền */}
        <div className="flex-1 min-h-0 overflow-auto relative">
          {loadingPerms ? (
            <div className="h-full min-h-[260px] flex items-center justify-center text-slate-500 gap-2 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-primary-600" />
              Đang tải ma trận phân quyền...
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-100 border-b border-slate-200 shadow-xs">
                <tr className="text-xs font-semibold text-slate-700 uppercase">
                  <th className="px-4 py-3 min-w-[220px] border-r border-slate-200 bg-slate-100">
                    Chức năng
                  </th>
                  {GRANULAR_COLUMNS.map((col) => {
                    const checkedCount = editableRows.filter((pq) => Boolean(pq[col.key])).length;
                    const allChecked = editableRows.length > 0 && checkedCount === editableRows.length;
                    const isIndeterminate = checkedCount > 0 && checkedCount < editableRows.length;

                    return (
                      <th key={col.key} className="px-3 py-2.5 text-center w-24 bg-slate-100">
                        <div className="flex flex-col items-center gap-1.5">
                          <span>{col.label}</span>
                          <TriStateCheckbox
                            checked={allChecked}
                            indeterminate={isIndeterminate}
                            disabled={isReadOnly || editableRows.length === 0}
                            onChange={(nextChecked) => handleColumnToggle(col.key, nextChecked)}
                            title={`Tick / bỏ tick toàn bộ cột ${col.label}`}
                            ariaLabel={`Chọn tất cả cột ${col.label}`}
                          />
                        </div>
                      </th>
                    );
                  })}
                  <th className="px-3 py-2.5 text-center w-28 border-l border-slate-200 bg-slate-200/70">
                    <div className="flex items-center justify-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-primary-600" />
                      <span>Toàn quyền</span>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {groupedChucNangs.map(([groupName, groupItems]) => {
                  const groupRows = groupItems
                    .map((cn) => phanQuyenMap.get(cn.id))
                    .filter((pq): pq is PhanQuyen => Boolean(pq));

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
                      {/* Hàng tiêu đề nhóm có checkbox tick cả nhóm */}
                      <tr className="bg-slate-100/80 border-y border-slate-200">
                        <td colSpan={8} className="px-4 py-2">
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

                      {/* Các dòng chức năng trong nhóm */}
                      {groupItems.map((cn) => {
                        const pq = phanQuyenMap.get(cn.id);
                        const isRowDirty = dirtyRowIds.has(cn.id);
                        const rowDisabled = isReadOnly || !pq;

                        return (
                          <tr
                            key={cn.id}
                            className={clsx(
                              "border-b border-slate-100 transition-colors",
                              isRowDirty ? "bg-amber-50/40" : "hover:bg-slate-50/70"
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
                Vai trò hệ thống không cho phép chỉnh sửa phân quyền.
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

      {/* Modal tạo vai trò mới */}
      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Tạo Vai trò mới"
      >
        <form onSubmit={handleCreateRole} className="p-5 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tên vai trò *
            </label>
            <input
              type="text"
              required
              className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
              value={newRoleName}
              onChange={(e) => setNewRoleName(e.target.value)}
              placeholder="VD: Kế toán, Nhân sự..."
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Mô tả</label>
            <textarea
              className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
              value={newRoleDesc}
              onChange={(e) => setNewRoleDesc(e.target.value)}
              placeholder="Mô tả chức trách của vai trò này"
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isCreatingRole}
              className="px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {isCreatingRole ? "Đang tạo..." : "Tạo mới"}
            </button>
          </div>
        </form>
      </FormModal>

      {/* Modal cảnh báo thay đổi chưa lưu khi đổi vai trò / rời trang */}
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
                  Vai trò{" "}
                  <span className="font-semibold text-slate-800">
                    {selectedRole?.tenVaiTro}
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
