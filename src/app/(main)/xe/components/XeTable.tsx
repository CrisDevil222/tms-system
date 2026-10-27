"use client";
import { usePermissions } from "@/hooks/usePermissions";

import { useMemo, useState } from "react";
import {
  createColumnHelper,
} from "@tanstack/react-table";
import { Edit, Trash2, MoreHorizontal } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import StatusBadge, { StatusType } from "@/components/ui/StatusBadge";
import clsx from "clsx";
import { format } from "date-fns";

type XeType = any;
const columnHelper = createColumnHelper<XeType>();

export default function XeTable({ data, loading, onEdit, onRefresh }: { data: any[], loading: boolean, onEdit: (row: any) => void, onRefresh: () => void }) {
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa?")) {
      await fetch(`/api/xe/${id}`, { method: "DELETE" });
      onRefresh();
    }
  };

  const columns = useMemo(() => [
    columnHelper.accessor("loaiNhaXe", {
      header: "Loại nhà xe",
      cell: (info) => info.getValue() === "ngoai" ? "Ngoài" : "Nội bộ",
    }),
    columnHelper.accessor("loaiPhuongTien", {
      header: "Loại phương tiện",
      cell: (info) => {
        const val = info.getValue();
        if (val === "xe_dau_keo") return "Xe đầu kéo";
        if (val === "xe_tai") return "Xe tải";
        return "-";
      },
    }),
    columnHelper.accessor("bienSoXe", { header: "Biển số", cell: (info) => <span className="font-medium text-gray-800">{info.getValue()}</span> }),
    columnHelper.accessor("soKhung", { header: "Số khung", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("soMay", { header: "Số máy", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("nhanHieu", { header: "Nhãn hiệu", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("thoiHanDangKiem", {
      header: "Hạn đăng kiểm",
      cell: (info) => {
        const val = info.getValue() as string;
        const canhBao = info.row.original.canhBaoDangKiem;
        if (!val) return "-";
        return <span className={clsx(canhBao && "text-red-600 font-bold")}>{format(new Date(val), "dd/MM/yyyy")}</span>;
      }
    }),
    columnHelper.accessor("trongTai", { header: "Trọng tải", cell: (info) => info.getValue() ? `${info.getValue()} tấn` : "-" }),
    columnHelper.accessor("namSanXuat", { header: "Năm SX", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("trangThai", {
      header: "Trạng thái",
      cell: (info) => {
        const val = info.getValue() as string;
        let status = "default";
        let label = val;
        if (val === "hoat_dong") { status = "success"; label = "Hoạt động"; }
        if (val === "sua_chua") { status = "warning"; label = "Sửa chữa"; }
        if (val === "ngung_hoat_dong") { status = "danger"; label = "Ngưng hoạt động"; }
        return <StatusBadge status={status as any} label={label} />;
      }
    }),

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
                  <button onClick={() => { setOpenDropdownId(null); onEdit(row); }} className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center">
                    <Edit className="w-4 h-4 mr-2 text-blue-600" /> Sửa
                  </button>
                  <button onClick={() => { setOpenDropdownId(null); handleDelete(row.id); }} className="w-full text-left px-4 py-2 hover:bg-red-50 text-red-600 flex items-center">
                    <Trash2 className="w-4 h-4 mr-2" /> Xóa
                  </button>
                </div>
              </>
            )}
          </div>
        );
      },
    }),
  ], [openDropdownId, onEdit]);

  return (
    <DataTable 
      columns={columns as any} 
      data={data} 
      loading={loading} 
    />
  );
}

