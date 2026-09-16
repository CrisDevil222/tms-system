import prisma from "@/lib/prisma";
import TemplateEditor from "../components/TemplateEditor";

export default async function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  const template = await prisma.mauDonPhieu.findUnique({
    where: { id: parseInt(resolvedParams.id) },
    include: {
      versions: {
        orderBy: { version: "desc" }
      }
    }
  });

  if (!template) {
    return <div className="p-12 text-center text-red-500">Mẫu in không tồn tại</div>;
  }

  // Get current version content
  const currentV = template.versions.find(v => v.version === template.currentVersion);
  
  const initialData = {
    ...template,
    noiDungTemplate: currentV?.noiDungTemplate || "",
    danhSachBienDongDuoc: currentV?.danhSachBienDongDuoc || "[]"
  };

  return <TemplateEditor initialData={initialData} />;
}
