import { auth } from "@/auth";
import prisma from "@/lib/prisma";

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
    if (user.activeSessionToken && tokenSession !== user.activeSessionToken) {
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
    if (user.activeSessionToken && tokenSession !== user.activeSessionToken) {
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

