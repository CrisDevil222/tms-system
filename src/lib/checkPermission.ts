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

const UNLIMITED_LO_HANG_DATE_NAMES = new Set([
  "nguyễn quang hùng",
  "phạm thị liên",
]);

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

    const roleName = (user.vaiTroRef?.tenVaiTro || "").trim().toLowerCase();
    const userName = (user.hoTen || "").trim().toLowerCase();

    if (
      user.vaiTro?.toLowerCase() === "admin" ||
      user.vaiTroRef?.laHeThong === true ||
      roleName === "admin" ||
      roleName === "quản trị viên (admin)"
    ) {
      return true;
    }

    if (
      UNLIMITED_LO_HANG_DATE_NAMES.has(roleName) ||
      UNLIMITED_LO_HANG_DATE_NAMES.has(userName)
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

