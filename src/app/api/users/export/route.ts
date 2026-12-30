import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { isCurrentUserAdmin } from "@/lib/checkPermission";
import {
  decryptExportPassword,
  isPasswordCryptoConfigured,
} from "@/lib/passwordCrypto";
import { buildUsersExcelBuffer, type ExportUserExcelRow } from "@/lib/exportUsersExcel";

export async function POST(req: NextRequest) {
  try {
    const isAdmin = await isCurrentUserAdmin();
    if (!isAdmin) {
      return NextResponse.json(
        { error: "Chỉ tài khoản Admin mới có quyền xuất danh sách tài khoản và mật khẩu" },
        { status: 403 }
      );
    }

    let search = "";
    let sessionPasswords: Record<string, string> = {};
    try {
      const body = await req.json();
      if (typeof body?.search === "string") search = body.search.trim();
      if (body?.sessionPasswords && typeof body.sessionPasswords === "object") {
        sessionPasswords = body.sessionPasswords as Record<string, string>;
      }
    } catch {
      // Allow empty POST body
    }

    const users = await prisma.user.findMany({
      where: search
        ? {
            OR: [
              { email: { contains: search, mode: "insensitive" } },
              { hoTen: { contains: search, mode: "insensitive" } },
            ],
          }
        : undefined,
      select: {
        id: true,
        email: true,
        hoTen: true,
        vaiTro: true,
        vaiTroRef: { select: { tenVaiTro: true, laHeThong: true } },
        matKhauEnc: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const cryptoReady = isPasswordCryptoConfigured();

    const rows: ExportUserExcelRow[] = users.map((user) => {
      const roleLabel =
        user.vaiTroRef?.tenVaiTro || (user.vaiTro === "admin" ? "Admin" : "Nhân viên");

      const decrypted = user.matKhauEnc ? decryptExportPassword(user.matKhauEnc) : null;
      const fromSession =
        typeof sessionPasswords[String(user.id)] === "string"
          ? sessionPasswords[String(user.id)]
          : null;
      const plainPwd = decrypted || fromSession || null;

      let passwordDisplay: string;
      if (plainPwd) {
        passwordDisplay = plainPwd;
      } else if (!cryptoReady) {
        passwordDisplay = "(Thiếu biến môi trường PASSWORD_EXPORT_KEY / AUTH_SECRET)";
      } else if (user.matKhauEnc) {
        passwordDisplay = "(Không giải mã được — kiểm tra khóa môi trường)";
      } else {
        passwordDisplay = "(Cần đặt lại mật khẩu 1 lần)";
      }

      return {
        email: user.email,
        hoTen: user.hoTen,
        roleLabel,
        passwordDisplay,
        hasPassword: Boolean(plainPwd),
      };
    });

    const buffer = await buildUsersExcelBuffer(rows);
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const filename = `danh-sach-tai-khoan-${yyyy}-${mm}-${dd}.xlsx`;

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
      },
    });
  } catch (error) {
    console.error("API EXPORT USERS ERROR:", error);
    return NextResponse.json(
      { error: "Lỗi xuất file Excel danh sách tài khoản" },
      { status: 500 }
    );
  }
}
