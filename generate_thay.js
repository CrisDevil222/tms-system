const fs = require('fs');
const path = require('path');

const m = {
  name: 'ThaySuaChua',
  route: 'thay-sua-chua',
  title: 'Thay thế sửa chữa',
  fields: [
    { name: 'thangPhatSinh', label: 'Tháng phát sinh', type: 'text', required: true },
    { name: 'soPhieu', label: 'Số phiếu', type: 'text', required: true },
    { name: 'ngaySua', label: 'Ngày sửa', type: 'date', required: true },
    { name: 'ngayThanhToan', label: 'Ngày thanh toán', type: 'date', required: false },
    { name: 'xeId', label: 'Xe', type: 'select_xe', required: false },
    { name: 'romoocId', label: 'Rơ-mooc', type: 'select_romooc', required: false },
    { name: 'loaiSuaChua', label: 'Loại sửa chữa', type: 'text', required: false },
    { name: 'noiSuaChua', label: 'Nơi sửa chữa', type: 'text', required: false },
    { name: 'tenHangMuc', label: 'Tên hạng mục', type: 'text', required: true },
    { name: 'soLuong', label: 'Số lượng', type: 'number', required: true },
    { name: 'donGia', label: 'Đơn giá', type: 'number', required: true },
    { name: 'thanhTien', label: 'Thành tiền', type: 'number', required: false },
    { name: 'ghiChu', label: 'Ghi chú', type: 'text', required: false },
  ],
  searchFields: ['soPhieu', 'loaiSuaChua', 'noiSuaChua', 'tenHangMuc', 'ghiChu'],
  customInclude: 'include: { xe: true, romooc: true },',
  customSearch: ''
};

function generateAPIList(m) {
  const modelCamel = m.name.charAt(0).toLowerCase() + m.name.slice(1);
  const searchCondition = m.searchFields.map(f => `{ ${f}: { contains: search } }`).join(',\n');
  
  return `import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const isAllowed = await checkPermission("${m.route.replace(/-/g, '_')}", "xem");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    
    let where: any = {};
    if (search) {
      where = {
        OR: [
          ${searchCondition}
        ]
      };
    }
    
    const data = await prisma.${modelCamel}.findMany({
      where,
      ${m.customInclude}
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi kết nối CSDL" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const isAllowed = await checkPermission("${m.route.replace(/-/g, '_')}", "them");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    
    const data = await prisma.${modelCamel}.create({
      data: body
    });
    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi tạo bản ghi" }, { status: 500 });
  }
}
`;
}

function generateAPIItem(m) {
  const modelCamel = m.name.charAt(0).toLowerCase() + m.name.slice(1);
    
  return `import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { checkPermission } from "@/lib/checkPermission";

const prisma = new PrismaClient();

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const isAllowed = await checkPermission("${m.route.replace(/-/g, '_')}", "sua");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const id = parseInt(params.id);
    const body = await req.json();

    const data = await prisma.${modelCamel}.update({
      where: { id },
      data: body
    });

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi cập nhật" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const isAllowed = await checkPermission("${m.route.replace(/-/g, '_')}", "xoa");
    if (!isAllowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const id = parseInt(params.id);

    await prisma.${modelCamel}.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Lỗi xóa" }, { status: 500 });
  }
}
`;
}

function generatePage(m) {
  return `"use client";
import { usePermissions } from "@/hooks/usePermissions";
import { useState, useEffect } from "react";
import { Plus, Search } from "lucide-react";
import ${m.name}Table from "./components/${m.name}Table";
import ${m.name}FormModal from "./components/${m.name}FormModal";
import PageHeader from "@/components/ui/PageHeader";

export default function ${m.name}Page() { 
  const { can } = usePermissions();
  const moduleCode = "${m.route.replace(/-/g, '_')}";

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(\`/api/${m.route}?search=\${encodeURIComponent(search)}\`);
      if (res.status === 403) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }
      setAccessDenied(false);
      const json = await res.json();
      setData(json.data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenAdd = () => {
    setSelectedItem(null);
    setIsFormOpen(true);
  };

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    setIsFormOpen(true);
  };

  if (accessDenied) {
    return (
      <div className="pb-12 space-y-6">
        <PageHeader title="Danh sách ${m.title}" />
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-md shadow-sm">
          <div className="ml-4">
            <h3 className="text-lg font-medium text-red-800">Truy cập bị từ chối</h3>
            <p className="mt-2 text-red-700">Bạn không có quyền xem dữ liệu này.</p>
          </div>
        </div>
      </div>
    );
  }

  // Calculate totals
  const totalQuantity = data.reduce((sum: number, item: any) => sum + (item.soLuong || 0), 0);
  const totalAmount = data.reduce((sum: number, item: any) => sum + (item.thanhTien || 0), 0);

  return (
    <div className="pb-12">
      <PageHeader 
        title="Danh sách ${m.title}"
        breadcrumbs={[
          { label: "Sửa chữa", href: "#" },
          { label: "${m.title}" }
        ]}
      >
        {can(moduleCode, "them") && (
          <button 
            onClick={handleOpenAdd}
            className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center font-medium shadow-sm transition"
          >
            <Plus className="w-5 h-5 mr-1" />
            Thêm mới
          </button>
        )}
      </PageHeader>

      <div className="p-6">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-wrap gap-4 items-center">
          <div className="relative flex-1 min-w-[250px]">
            <Search className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" />
            <input 
              type="text" 
              placeholder="Tìm kiếm..." 
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <${m.name}Table 
            data={data} 
            loading={loading} 
            onEdit={handleEdit}
            onRefresh={fetchData}
          />
          
          {!loading && data.length > 0 && (
            <div className="bg-gray-50 border-t border-gray-200 p-4 font-bold text-gray-800 flex justify-between">
              <div>TỔNG CỘNG: {data.length} phiếu</div>
              <div className="flex gap-12 mr-16">
                <div>Tổng SL: {totalQuantity.toLocaleString()}</div>
                <div>Tổng tiền: {totalAmount.toLocaleString()}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      <${m.name}FormModal 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        initialData={selectedItem}
        onSuccess={fetchData}
      />
    </div>
  );
}
`;
}

function generateTable(m) {
  const columns = m.fields.map(f => {
    if (f.name === 'xeId') {
      return `    columnHelper.accessor("xe", { header: "Xe", cell: (info) => <span className="font-medium text-gray-800">{info.getValue()?.bienSoXe || "-"}</span> }),`;
    }
    if (f.name === 'romoocId') {
      return `    columnHelper.accessor("romooc", { header: "Rơ-mooc", cell: (info) => <span className="font-medium text-gray-800">{info.getValue()?.bienSoRoMooc || "-"}</span> }),`;
    }
    if (f.type === 'date') return `    columnHelper.accessor("${f.name}", { header: "${f.label}", cell: (info) => info.getValue() ? new Date(info.getValue()).toLocaleDateString('vi-VN') : "-" }),`;
    if (f.type === 'number') return `    columnHelper.accessor("${f.name}", { header: "${f.label}", cell: (info) => info.getValue()?.toLocaleString() || "-" }),`;
    return `    columnHelper.accessor("${f.name}", { header: "${f.label}", cell: (info) => info.getValue() || "-" }),`;
  }).join('\n');

  return `"use client";
import { usePermissions } from "@/hooks/usePermissions";
import { useMemo, useState } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { Edit, Trash2, MoreHorizontal } from "lucide-react";
import DataTable from "@/components/ui/DataTable";

const columnHelper = createColumnHelper<any>();

export default function ${m.name}Table({ data, loading, onEdit, onRefresh }: { data: any[], loading: boolean, onEdit: (row: any) => void, onRefresh: () => void }) {
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const { can } = usePermissions();
  const moduleCode = "${m.route.replace(/-/g, '_')}";

  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa?")) {
      await fetch(\`/api/${m.route}/\${id}\`, { method: "DELETE" });
      onRefresh();
    }
  };

  const columns = useMemo(() => [
${columns}
    columnHelper.display({
      id: "actions",
      header: "Thao tác",
      cell: (info) => {
        const row = info.row.original;
        const isOpen = openDropdownId === row.id;
        
        return (
          <div className="relative flex justify-end">
            <button 
              onClick={() => setOpenDropdownId(isOpen ? null : row.id)}
              className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-600 transition"
            >
              <MoreHorizontal className="w-5 h-5" />
            </button>
            
            {isOpen && (
              <>
                <div 
                  className="fixed inset-0 z-10"
                  onClick={() => setOpenDropdownId(null)}
                />
                <div className="absolute right-0 top-full mt-1 w-32 bg-white border border-gray-100 rounded-lg shadow-xl z-20 py-1 text-sm overflow-hidden">
                  {can(moduleCode, "sua") && (
                    <button onClick={() => { setOpenDropdownId(null); onEdit(row); }} className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center">
                      <Edit className="w-4 h-4 mr-2 text-blue-600" /> Sửa
                    </button>
                  )}
                  {can(moduleCode, "xoa") && (
                    <button onClick={() => { setOpenDropdownId(null); handleDelete(row.id); }} className="w-full text-left px-4 py-2 hover:bg-red-50 text-red-600 flex items-center">
                      <Trash2 className="w-4 h-4 mr-2" /> Xóa
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        );
      },
    }),
  ], [openDropdownId, onEdit, can]);

  return (
    <DataTable 
      columns={columns as any} 
      data={data} 
      loading={loading} 
      emptyMessage="Không tìm thấy dữ liệu" 
    />
  );
}
`;
}

function generateFormModal(m) {
  let zods = m.fields.map(f => {
    let z = `z.string()`;
    if (f.type === 'number') z = `z.coerce.number()`;
    if (f.type === 'date') z = `z.string()`;
    if (f.type === 'select_xe' || f.type === 'select_romooc') z = `z.coerce.number()`;
    
    if (!f.required) z += `.optional().nullable().or(z.literal(''))`;
    else if (f.type !== 'number' && f.type !== 'select_xe' && f.type !== 'select_romooc') z += `.min(1, "Không được để trống")`;
    return `${f.name}: ${z}`;
  }).join(',\n  ');

  let defaultValues = m.fields.map(f => {
    let val = `""`;
    if (f.type === 'number') val = `""`;
    return `${f.name}: initialData?.${f.name} ? (typeof initialData.${f.name} === 'string' && initialData.${f.name}.includes('T') ? initialData.${f.name}.split('T')[0] : initialData.${f.name}) : ${val}`;
  }).join(',\n      ');

  let inputs = m.fields.map(f => {
    if (f.type === 'select_xe') {
      return `
    <div>
      <label className="block text-sm font-medium mb-1">Xe${f.required ? ' *' : ''}</label>
      <Controller
        control={control}
        name="xeId"
        render={({ field }) => (
          <select {...field} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
            <option value="">Chọn xe...</option>
            {xeOptions.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      />
      {errors.xeId && <span className="text-red-500 text-xs">{String(errors.xeId.message)}</span>}
    </div>`;
    }
    if (f.type === 'select_romooc') {
      return `
    <div>
      <label className="block text-sm font-medium mb-1">Rơ-mooc${f.required ? ' *' : ''}</label>
      <Controller
        control={control}
        name="romoocId"
        render={({ field }) => (
          <select {...field} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 bg-white">
            <option value="">Chọn rơ-mooc...</option>
            {romoocOptions.map((o: any) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      />
      {errors.romoocId && <span className="text-red-500 text-xs">{String(errors.romoocId.message)}</span>}
    </div>`;
    }
    return `
    <div>
      <label className="block text-sm font-medium mb-1">${f.label}${f.required ? ' *' : ''}</label>
      <input type="${f.type === 'date' ? 'date' : (f.type === 'number' ? 'number' : 'text')}" step="${f.type === 'number' ? 'any' : ''}" {...register("${f.name}")} className="${f.name === 'thanhTien' ? 'w-full px-3 py-2 border rounded-lg bg-gray-50 focus:outline-none' : 'w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500'}" />
      {errors.${f.name} && <span className="text-red-500 text-xs">{String(errors.${f.name}.message)}</span>}
    </div>`;
  }).join('');

  return `"use client";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import FormModal from "@/components/ui/FormModal";

const schema = z.object({
  ${zods}
});

export default function ${m.name}FormModal({ 
  isOpen, onClose, initialData, onSuccess 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any; onSuccess: () => void;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [xeOptions, setXeOptions] = useState<any[]>([]);
  const [romoocOptions, setRomoocOptions] = useState<any[]>([]);

  const { register, handleSubmit, formState: { errors }, reset, control, watch, setValue } = useForm<any>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    if (isOpen) {
      fetch('/api/xe?limit=1000').then(res => res.json()).then(json => {
        if(json.data) setXeOptions(json.data.map((x: any) => ({ value: String(x.id), label: x.bienSoXe })));
      });
      fetch('/api/ro-mooc?limit=1000').then(res => res.json()).then(json => {
        if(json.data) setRomoocOptions(json.data.map((x: any) => ({ value: String(x.id), label: x.bienSoRoMooc })));
      });
    }
  }, [isOpen]);

  const soLuong = watch("soLuong");
  const donGia = watch("donGia");

  useEffect(() => {
    if (soLuong && donGia) {
      const calc = parseFloat(soLuong) * parseFloat(donGia);
      if (!isNaN(calc)) setValue("thanhTien", calc);
    }
  }, [soLuong, donGia, setValue]);

  useEffect(() => {
    if (initialData) {
      reset({
        ${defaultValues}
      });
    } else {
      reset();
    }
  }, [initialData, reset]);

  if (!isOpen) return null;

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      ${m.fields.filter(f => f.type === 'date').map(f => `if (data.${f.name}) data.${f.name} = new Date(data.${f.name}).toISOString();`).join('\n      ')}
      
      const url = initialData ? \`/api/${m.route}/\${initialData.id}\` : \`/api/${m.route}\`;
      const method = initialData ? "PATCH" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });
      
      if (res.ok) {
        onSuccess();
        onClose();
      } else {
        const err = await res.json();
        alert(err.error || "Có lỗi xảy ra");
      }
    } catch (e) {
      alert("Lỗi kết nối");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <FormModal 
      isOpen={isOpen} 
      onClose={onClose} 
      title={initialData ? "Cập nhật ${m.title.toLowerCase()}" : "Thêm ${m.title.toLowerCase()} mới"}
    >
      <div className="p-6">
        <form id="${m.route}-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            ${inputs}
          </div>
        </form>
      </div>

      <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl sticky bottom-0 z-10">
        <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">Hủy</button>
        <button type="submit" form="${m.route}-form" disabled={isSubmitting} className="px-6 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg flex items-center font-medium shadow-sm transition">
          {isSubmitting ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
          {isSubmitting ? "Đang lưu..." : "Lưu lại"}
        </button>
      </div>
    </FormModal>
  );
}
`;
}

const apiDir = path.join('C:/project2/src/app/api', m.route);
const apiIdDir = path.join(apiDir, '[id]');
const uiDir = path.join('C:/project2/src/app/(main)', m.route);
const uiCompDir = path.join(uiDir, 'components');

fs.mkdirSync(apiIdDir, { recursive: true });
fs.mkdirSync(uiCompDir, { recursive: true });

fs.writeFileSync(path.join(apiDir, 'route.ts'), generateAPIList(m));
fs.writeFileSync(path.join(apiIdDir, 'route.ts'), generateAPIItem(m));

fs.writeFileSync(path.join(uiDir, 'page.tsx'), generatePage(m));
fs.writeFileSync(path.join(uiCompDir, m.name + 'Table.tsx'), generateTable(m));
fs.writeFileSync(path.join(uiCompDir, m.name + 'FormModal.tsx'), generateFormModal(m));

console.log("ThaySuaChua module generated perfectly.");
