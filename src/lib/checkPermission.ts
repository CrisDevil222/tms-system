import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { isSessionTokenValid } from "@/lib/sessionTokens";

export async function checkPermission(
  maChucNang: string, 
  hanhDong: "xem" | "them" | "sua" | "xoa" | "inAn" | "xuatDuLieu"
): Promise<boolean> {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) return false;
    
    const userId = parseInt(session.user.id as string);
    if (isNaN(userId)) return false;
    
    const user = await prisma.user.findUnique({ 
      where: { id: userId },
      include: { vaiTroRef: true }
    });
    
    if (!user || user.trangThai === "khoa") return false;
    
    const tokenSession = (session.user as any).sessionToken;
    if (!isSessionTokenValid(user.activeSessionToken, tokenSession)) {
      return false;
    }
    
    const vaiTro = user.vaiTroRef;
    if (vaiTro?.laHeThong) return true;
    
    const chucNang = await prisma.chucNang.findUnique({ where: { maChucNang } });
    if (!chucNang) {
      if (!vaiTro) return user.vaiTro === "admin";
      return false;
    }

    // Ưu tiên kiểm tra phân quyền riêng theo từng tài khoản trước
    const userPerm = await prisma.phanQuyenTaiKhoan.findUnique({
      where: {
        userId_chucNangId: {
          userId: user.id,
          chucNangId: chucNang.id
        }
      }
    });

    if (userPerm) {
      return userPerm[hanhDong] === true || userPerm.toanQuyen === true;
    }

    if (!vaiTro) {
      // Fallback nếu tài khoản chưa gắn vai trò
      return user.vaiTro === "admin";
    }
    
    const phanQuyen = await prisma.phanQuyen.findUnique({
      where: {
        vaiTroId_chucNangId: {
          vaiTroId: vaiTro.id,
          chucNangId: chucNang.id
        }
      }
    });
    
    if (!phanQuyen) return false;
    
    return phanQuyen[hanhDong] === true || phanQuyen.toanQuyen === true;
  } catch (error) {
    console.error("Lỗi khi kiểm tra quyền:", error);
    return false;
  }
}

export async function isCurrentUserAdmin(): Promise<boolean> {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) return false;

    const userId = parseInt(session.user.id as string);
    if (isNaN(userId)) return false;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { vaiTroRef: true },
    });

    if (!user) return false;

    const tokenSession = (session.user as any).sessionToken;
    if (!isSessionTokenValid(user.activeSessionToken, tokenSession)) {
      return false;
    }

    if (user.vaiTro?.toLowerCase() === "admin") return true;
    if (user.vaiTroRef?.laHeThong) return true;
    if (user.vaiTroRef?.tenVaiTro?.toLowerCase() === "admin") return true;

    return false;
  } catch (error) {
    console.error("Lỗi khi kiểm tra quyền admin:", error);
    return false;
  }
}

export function normalizeAccountText(value?: string | null): string {
  return (value || "").normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

const PRIVILEGED_NAMED_ACCOUNTS = new Set([
  "nguyễn quang hùng",
  "phạm thị liên",
]);

export function isPrivilegedPersonName(value?: string | null): boolean {
  return PRIVILEGED_NAMED_ACCOUNTS.has(normalizeAccountText(value));
}

function getOverviewAllowedEmails(): Set<string> {
  const raw = process.env.OVERVIEW_ALLOWED_EMAILS || "";
  return new Set(
    raw
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isUserAllowedOverview(user: {
  email?: string | null;
  hoTen?: string | null;
  vaiTro?: string | null;
  trangThai?: string | null;
  vaiTroRef?: { laHeThong?: boolean | null; tenVaiTro?: string | null } | null;
}): boolean {
  if (!user || user.trangThai === "khoa") return false;

  const legacyRole = normalizeAccountText(user.vaiTro);
  const roleName = normalizeAccountText(user.vaiTroRef?.tenVaiTro);
  const userName = normalizeAccountText(user.hoTen);
  const emailLower = (user.email || "").trim().toLowerCase();

  // 1. Tài khoản mang quyền Admin
  if (
    legacyRole === "admin" ||
    user.vaiTroRef?.laHeThong === true ||
    roleName === "admin" ||
    roleName === "quản trị viên (admin)" ||
    roleName.includes("admin")
  ) {
    return true;
  }

  // 2. Tài khoản Nguyễn Quang Hùng hoặc Phạm Thị Liên (theo họ tên hoặc tên vai trò gắn riêng)
  if (
    PRIVILEGED_NAMED_ACCOUNTS.has(userName) ||
    PRIVILEGED_NAMED_ACCOUNTS.has(roleName)
  ) {
    return true;
  }

  // 3. Cấu hình bổ sung qua biến môi trường OVERVIEW_ALLOWED_EMAILS (nếu có)
  if (emailLower && getOverviewAllowedEmails().has(emailLower)) {
    return true;
  }

  return false;
}

export async function canCurrentUserAccessOverview(): Promise<boolean> {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) return false;

    const userId = parseInt(session.user.id as string, 10);
    if (Number.isNaN(userId)) return false;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { vaiTroRef: true },
    });

    if (!user || user.trangThai === "khoa") return false;

    const tokenSession = (session.user as { sessionToken?: string }).sessionToken;
    if (!isSessionTokenValid(user.activeSessionToken, tokenSession)) {
      return false;
    }

    return isUserAllowedOverview(user);
  } catch (error) {
    console.error("Lỗi khi kiểm tra quyền truy cập Tổng quan:", error);
    return false;
  }
}

const FALLBACK_MENU_ROUTES: Array<{ href: string; maChucNang: string }> = [
  { href: "/lo-hang", maChucNang: "lo_hang" },
  { href: "/dieu-xe", maChucNang: "dieu_xe" },
  { href: "/ghep-xe-tai-xe", maChucNang: "dieu_xe" },
  { href: "/quan-ly-cont", maChucNang: "quan_ly_cont" },
  { href: "/khach-hang", maChucNang: "khach_hang" },
  { href: "/xe", maChucNang: "xe" },
  { href: "/ro-mooc", maChucNang: "romooc" },
  { href: "/tai-xe", maChucNang: "tai_xe" },
  { href: "/cang-depot", maChucNang: "cang_depot" },
  { href: "/tuyen-duong", maChucNang: "tuyen_duong" },
  { href: "/hang-hoa", maChucNang: "hang_hoa" },
  { href: "/gia-cuoc-vo-cont", maChucNang: "gia_cuoc_vo_cont" },
  { href: "/ty-gia-tien-te", maChucNang: "ty_gia_tien_te" },
  { href: "/dinh-muc-dau", maChucNang: "dinh_muc_dau" },
  { href: "/gia-dau", maChucNang: "gia_dau" },
  { href: "/dau-cap-xe", maChucNang: "dau_cap_xe" },
  { href: "/tam-ung", maChucNang: "tam_ung" },
  { href: "/cong-no", maChucNang: "cong_no" },
  { href: "/thu-chi-lai-xe", maChucNang: "thu_chi_lai_xe" },
  { href: "/luong-lai-xe", maChucNang: "luong_lai_xe" },
  { href: "/vat-tu-phu-tung", maChucNang: "vat_tu_phu_tung" },
  { href: "/xuat-kho", maChucNang: "xuat_kho" },
  { href: "/thay-sua-chua", maChucNang: "thay_sua_chua" },
  { href: "/quan-ly-qua-han", maChucNang: "quan_ly_qua_han" },
  { href: "/bao-cao/doanh-thu-loi-nhuan", maChucNang: "bao_cao_doanh_thu" },
  { href: "/bao-cao/sua-chua", maChucNang: "bao_cao_sua_chua" },
  { href: "/bao-cao/cong-no", maChucNang: "bao_cao_cong_no" },
  { href: "/bao-cao/luong-lai-xe", maChucNang: "bao_cao_luong" },
  { href: "/templates", maChucNang: "mau_don_phieu" },
];

export async function getOverviewAccessAndFallback(): Promise<{
  allowed: boolean;
  redirectTo: string;
}> {
  try {
    const session = await auth();
    if (!session?.user) {
      return { allowed: false, redirectTo: "/login" };
    }

    if (!session.user.id) {
      return { allowed: false, redirectTo: "/cau-hinh" };
    }

    const userId = parseInt(session.user.id as string, 10);
    if (Number.isNaN(userId)) {
      return { allowed: false, redirectTo: "/cau-hinh" };
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { vaiTroRef: true },
    });

    if (!user || user.trangThai === "khoa") {
      return { allowed: false, redirectTo: "/cau-hinh" };
    }

    const tokenSession = (session.user as { sessionToken?: string }).sessionToken;
    if (!isSessionTokenValid(user.activeSessionToken, tokenSession)) {
      return { allowed: false, redirectTo: "/cau-hinh" };
    }

    if (isUserAllowedOverview(user)) {
      return { allowed: true, redirectTo: "/" };
    }

    const [chucNangs, rolePerms, userPerms] = await Promise.all([
      prisma.chucNang.findMany({ select: { id: true, maChucNang: true } }),
      user.vaiTroRef
        ? prisma.phanQuyen.findMany({ where: { vaiTroId: user.vaiTroRef.id } })
        : Promise.resolve([]),
      prisma.phanQuyenTaiKhoan.findMany({ where: { userId: user.id } }),
    ]);

    const chucNangIdByCode = new Map(chucNangs.map((cn) => [cn.maChucNang, cn.id]));
    const rolePermMap = new Map(rolePerms.map((p) => [p.chucNangId, p]));
    const userPermMap = new Map(userPerms.map((p) => [p.chucNangId, p]));

    for (const route of FALLBACK_MENU_ROUTES) {
      const chucNangId = chucNangIdByCode.get(route.maChucNang);
      if (!chucNangId) continue;

      const userOverride = userPermMap.get(chucNangId);
      const rolePerm = rolePermMap.get(chucNangId);
      const source = userOverride ?? rolePerm;

      if (Boolean(source?.xem || source?.toanQuyen)) {
        return { allowed: false, redirectTo: route.href };
      }
    }

    return { allowed: false, redirectTo: "/cau-hinh" };
  } catch (error) {
    console.error("Lỗi khi kiểm tra quyền và đường dẫn mặc định:", error);
    return { allowed: false, redirectTo: "/cau-hinh" };
  }
}

/**
 * Kiểm tra tài khoản hiện tại có quyền xem lô hàng không giới hạn ngày tháng hay không:
 * - Tài khoản thuộc vai trò Admin / hệ thống (laHeThong = true)
 * - Tài khoản có vai trò hoặc họ tên là "Nguyễn Quang Hùng" hoặc "Phạm Thị Liên"
 * - Tài khoản/vai trò được cấp quyền đặc biệt "lo_hang_khong_gioi_han_ngay"
 */
export async function hasUnlimitedLoHangDateAccess(): Promise<boolean> {
  try {
    const session = await auth();
    if (!session || !session.user || !session.user.id) return false;

    const userId = parseInt(session.user.id as string, 10);
    if (Number.isNaN(userId)) return false;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { vaiTroRef: true },
    });

    if (!user || user.trangThai === "khoa") return false;

    const tokenSession = (session.user as { sessionToken?: string }).sessionToken;
    if (!isSessionTokenValid(user.activeSessionToken, tokenSession)) {
      return false;
    }

    const legacyRole = normalizeAccountText(user.vaiTro);
    const roleName = normalizeAccountText(user.vaiTroRef?.tenVaiTro);
    const userName = normalizeAccountText(user.hoTen);

    if (
      legacyRole === "admin" ||
      user.vaiTroRef?.laHeThong === true ||
      roleName === "admin" ||
      roleName === "quản trị viên (admin)"
    ) {
      return true;
    }

    if (
      PRIVILEGED_NAMED_ACCOUNTS.has(roleName) ||
      PRIVILEGED_NAMED_ACCOUNTS.has(userName)
    ) {
      return true;
    }

    const specialChucNang = await prisma.chucNang.findUnique({
      where: { maChucNang: "lo_hang_khong_gioi_han_ngay" },
    });
    if (!specialChucNang) return false;

    const userOverride = await prisma.phanQuyenTaiKhoan.findUnique({
      where: {
        userId_chucNangId: {
          userId: user.id,
          chucNangId: specialChucNang.id,
        },
      },
    });
    if (userOverride) {
      return userOverride.xem === true || userOverride.toanQuyen === true;
    }

    if (!user.vaiTroRef) return false;

    const rolePerm = await prisma.phanQuyen.findUnique({
      where: {
        vaiTroId_chucNangId: {
          vaiTroId: user.vaiTroRef.id,
          chucNangId: specialChucNang.id,
        },
      },
    });
    if (!rolePerm) return false;

    return rolePerm.xem === true || rolePerm.toanQuyen === true;
  } catch (error) {
    console.error("Lỗi khi kiểm tra quyền xem lô hàng không giới hạn ngày:", error);
    return false;
  }
}

