import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { auth } from "@/auth";
import { normalizeCompanyEmail } from "@/lib/emailDomain";
import { encryptExportPassword } from "@/lib/passwordCrypto";

function generatePassword(length = 10) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let pwd = "";
  for (let i = 0; i < length; i++) {
    pwd += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pwd;
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    const currentUser = session?.user as any;
    if (currentUser?.vaiTro !== 'admin') return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    if (Number.isNaN(id)) {
      return NextResponse.json({ error: "ID tài khoản không hợp lệ" }, { status: 400 });
    }

    const targetUser = await prisma.user.findUnique({
      where: { id },
      include: { vaiTroRef: true }
    });
    if (!targetUser) {
      return NextResponse.json({ error: "Không tìm thấy tài khoản" }, { status: 404 });
    }

    const isSelf = currentUser?.id === id.toString() || currentUser?.email === targetUser.email;
    const body = await req.json();

    const updateData: any = {};

    if (body.hoTen !== undefined) {
      const trimmedName = String(body.hoTen).trim();
      if (!trimmedName) {
        return NextResponse.json({ error: "Họ và tên không được để trống" }, { status: 400 });
      }
      updateData.hoTen = trimmedName;
    }

    if (body.email !== undefined) {
      const normalized = normalizeCompanyEmail(String(body.email));
      if (normalized.error || !normalized.email) {
        return NextResponse.json({ error: normalized.error || "Email không hợp lệ" }, { status: 400 });
      }
      if (normalized.email !== targetUser.email.toLowerCase()) {
        const existingEmail = await prisma.user.findUnique({
          where: { email: normalized.email },
        });
        if (existingEmail && existingEmail.id !== id) {
          return NextResponse.json({ error: "Email đã được sử dụng bởi tài khoản khác" }, { status: 400 });
        }
        updateData.email = normalized.email;
        if (!isSelf) {
          updateData.activeSessionToken = crypto.randomUUID();
        }
      }
    }

    if (body.vaiTroId !== undefined) {
      if (body.vaiTroId === null || body.vaiTroId === "") {
        if (isSelf || targetUser.vaiTroRef?.laHeThong) {
          return NextResponse.json({ error: "Không thể bỏ vai trò của tài khoản Quản trị viên hoặc chính bạn" }, { status: 400 });
        }
        updateData.vaiTroId = null;
        updateData.vaiTro = "nhan_vien";
      } else {
        const vaiTroIdNum = Number(body.vaiTroId);
        const role = Number.isNaN(vaiTroIdNum)
          ? null
          : await prisma.vaiTro.findUnique({ where: { id: vaiTroIdNum } });
        if (!role) {
          return NextResponse.json({ error: "Vai trò không tồn tại" }, { status: 400 });
        }
        if ((isSelf || targetUser.vaiTroRef?.laHeThong) && !role.laHeThong) {
          return NextResponse.json({ error: "Không thể hạ quyền tài khoản Quản trị viên hệ thống hoặc chính bạn" }, { status: 400 });
        }
        updateData.vaiTroId = role.id;
        updateData.vaiTro = role.laHeThong ? "admin" : "nhan_vien";
      }
    } else if (body.vaiTro !== undefined) {
      updateData.vaiTro = body.vaiTro;
    }

    if (body.trangThai !== undefined) {
      if (body.trangThai === "khoa" && (isSelf || targetUser.vaiTroRef?.laHeThong)) {
        return NextResponse.json({ error: "Không thể tự khóa hoặc khóa tài khoản Quản trị viên hệ thống" }, { status: 400 });
      }
      if (body.trangThai === "hoat_dong" || body.trangThai === "khoa") {
        updateData.trangThai = body.trangThai;
      }
    }

    let rawPassword: string | null = null;
    const manualPwd =
      typeof body.newPassword === "string"
        ? body.newPassword
        : typeof body.matKhau === "string"
          ? body.matKhau
          : "";

    if (manualPwd.length > 0) {
      if (manualPwd.length < 6) {
        return NextResponse.json({ error: "Mật khẩu mới phải có ít nhất 6 ký tự" }, { status: 400 });
      }
      updateData.matKhauHash = await bcrypt.hash(manualPwd, 10);
      updateData.matKhauEnc = encryptExportPassword(manualPwd);
    } else if (body.resetPassword) {
      rawPassword = generatePassword(10);
      updateData.matKhauHash = await bcrypt.hash(rawPassword, 10);
      updateData.matKhauEnc = encryptExportPassword(rawPassword);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        hoTen: true,
        vaiTro: true,
        vaiTroId: true,
        vaiTroRef: { select: { tenVaiTro: true, laHeThong: true } },
        trangThai: true,
      }
    });

    return NextResponse.json({ data: updated, tempPassword: rawPassword, message: "Cập nhật thành công" });
  } catch (error) {
    console.error("API PATCH USER ERROR:", error);
    return NextResponse.json({ error: "Lỗi hệ thống" }, { status: 500 });
  }
}


export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await auth();
    const currentUser = session?.user as any;
    if (currentUser?.vaiTro !== 'admin') return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id);
    
    // Check if the user exists
    const targetUser = await prisma.user.findUnique({
      where: { id },
      include: { vaiTroRef: true }
    });
    
    if (!targetUser) {
      return NextResponse.json({ error: "Không tìm thấy tài khoản" }, { status: 404 });
    }
    
    // 1. Chặn không cho xóa tài khoản đang đăng nhập
    if (currentUser?.id === id.toString() || currentUser?.email === targetUser.email) {
      return NextResponse.json({ error: "Không thể tự xóa tài khoản đang đăng nhập" }, { status: 400 });
    }
    
    // 2. Chặn xóa tài khoản Admin gốc (laHeThong=true)
    if (targetUser.vaiTroRef?.laHeThong) {
      return NextResponse.json({ error: "Không thể xóa tài khoản Quản trị viên hệ thống" }, { status: 400 });
    }

    await prisma.user.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Xóa tài khoản thành công" });
  } catch (error: any) {
    console.error("API DELETE USER ERROR:", error);
    return NextResponse.json({ error: error.message || "Lỗi hệ thống" }, { status: 500 });
  }
}
