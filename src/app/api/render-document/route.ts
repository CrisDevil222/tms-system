import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { mapDataToTemplate, renderHtmlToPdf } from "@/services/pdf-service";

export const maxDuration = 30;
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { templateId, entityType, entityId, isPreview, previewData } = body;

    let entityData: any = {};

    // 1. Fetch Template
    let htmlContentToRender = "";
    if (templateId) {
      const mauDonPhieu = await prisma.mauDonPhieu.findUnique({
        where: { id: parseInt(templateId) },
        include: { versions: true }
      });
      if (mauDonPhieu) {
        // Lấy version hiện tại hoặc được yêu cầu
        const versionData = mauDonPhieu.versions.find((v) => v.version === mauDonPhieu.currentVersion);
        if (versionData) {
          htmlContentToRender = versionData.noiDungTemplate;
        }
      }
    } else if (isPreview && body.htmlTemplate) {
      // Allow previewing raw HTML from editor before saving
      htmlContentToRender = body.htmlTemplate;
    }

    if (!htmlContentToRender) {
      return NextResponse.json({ error: "Không tìm thấy mẫu đơn hoặc nội dung template" }, { status: 404 });
    }

    // 2. Fetch Entity Data
    if (isPreview && previewData) {
      entityData = previewData;
    } else if (entityType === "LoHang" && entityId) {
      const loHang = await prisma.loHang.findUnique({ where: { id: parseInt(entityId) } });
      if (!loHang) {
        return NextResponse.json({ error: "Không tìm thấy dữ liệu Lô hàng" }, { status: 404 });
      }
      entityData = loHang;
    } else {
      return NextResponse.json({ error: "Thiếu thông tin entity" }, { status: 400 });
    }

    const thongTinCongTy = await prisma.thongTinCongTy.findUnique({ where: { id: 1 } });
    if (thongTinCongTy) {
      entityData.thongTinCongTy = thongTinCongTy;
    }

    // 3. Map Data to Template
    const mappedHtml = mapDataToTemplate(htmlContentToRender, entityData);

    // 4. Wrap with basic HTML structure if needed to ensure PDF styles render correctly
    const finalHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body { font-family: 'Arial', sans-serif; line-height: 1.5; color: #333; }
          /* Additional global print styles can go here */
        </style>
      </head>
      <body>
        ${mappedHtml}
      </body>
      </html>
    `;

    // 5. Render PDF
    const pdfBuffer = await renderHtmlToPdf(finalHtml);

    // 6. Save History (optional, skip if preview)
    if (!isPreview && entityType && entityId) {
      await prisma.lichSuXuatPhieu.create({
        data: {
          entityType,
          entityId: parseInt(entityId),
          nguoiXuat: session.user.name || session.user.email || "User"
        }
      });
    }

    // Return PDF
    return new NextResponse(pdfBuffer as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': 'inline; filename="document.pdf"' // Use inline to show in browser, attachment to download
      }
    });

  } catch (error) {
    console.error("Lỗi API render document:", error);
    return NextResponse.json({ error: "Đã xảy ra lỗi khi tạo PDF" }, { status: 500 });
  }
}
