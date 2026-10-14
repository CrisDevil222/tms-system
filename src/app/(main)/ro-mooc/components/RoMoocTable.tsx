"use client";
import { usePermissions } from "@/hooks/usePermissions";

import { useMemo, useState } from "react";
import {
  createColumnHelper,
} from "@tanstack/react-table";
import { Edit, Trash2 } from "lucide-react";
import DataTable from "@/components/ui/DataTable";
import StatusBadge, { StatusType } from "@/components/ui/StatusBadge";
import clsx from "clsx";
import { format } from "date-fns";

type RoMoocType = any;
const columnHelper = createColumnHelper<RoMoocType>();

export default function RoMoocTable({ data, loading, onEdit, onRefresh }: { data: any[], loading: boolean, onEdit: (row: any) => void, onRefresh: () => void }) {
  

  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa?")) {
      await fetch(`/api/ro-mooc/${id}`, { method: "DELETE" });
      onRefresh();
    }
  };

  const columns = useMemo(() => [
    columnHelper.accessor("loaiPhuongTien", {
      header: "Loại phương tiện",
      cell: (info) => {
        const val = info.getValue();
        if (val === "xe_dau_keo") return "Xe đầu kéo";
        if (val === "xe_tai") return "Xe tải";
        return "-";
      },
    }),
    columnHelper.accessor("bienSoRoMooc", { header: "Biển số", cell: (info) => <span className="font-medium text-gray-800">{info.getValue()}</span> }),
    columnHelper.accessor("soKhung", { header: "Số khung", cell: (info) => info.getValue() || "-" }),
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
        return (
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit(row);
              }}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors shadow-sm cursor-pointer"
              title="Chỉnh sửa"
            >
              <Edit className="w-3.5 h-3.5 text-blue-600" />
              <span>Sửa</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(row.id);
              }}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors shadow-sm cursor-pointer"
              title="Xóa"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-600" />
              <span>Xóa</span>
            </button>
          </div>
        );
      },
    }),
  ], [onEdit]);

  return (
    <DataTable 
      columns={columns as any} 
      data={data} 
      loading={loading} 
    />
  );
}
