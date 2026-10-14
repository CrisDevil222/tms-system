"use client";
import { useMemo } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { Edit2, Trash2 } from "lucide-react";
import DataTable from "@/components/ui/DataTable";

const columnHelper = createColumnHelper<any>();

export default function GhepXeTable({ 
  data, 
  loading, 
  onEdit, 
  onRefresh 
}: { 
  data: any[]; 
  loading: boolean; 
  onEdit: (row: any) => void; 
  onRefresh: () => void; 
}) {
  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa cấu hình ghép xe này?")) {
      const res = await fetch(`/api/ghep-xe-tai-xe/${id}`, { method: "DELETE" });
      if (res.ok) {
        onRefresh();
      } else {
        alert("Lỗi khi xóa bản ghi");
      }
    }
  };

  const columns = useMemo(() => [
    columnHelper.accessor("xe.bienSoXe", { 
      header: "Biển số xe", 
      cell: (info) => <span className="font-bold text-slate-900">{info.getValue() || "-"}</span> 
    }),
    columnHelper.accessor("romooc.bienSoRoMooc", { 
      header: "Rơ-moóc đang ghép", 
      cell: (info) => info.getValue() || "-" 
    }),
    columnHelper.accessor("taiXe.hoTen", { 
      header: "Tài xế đang phụ trách", 
      cell: (info) => info.getValue() || "-" 
    }),
    columnHelper.accessor("ghiChu", { 
      header: "Ghi chú", 
      cell: (info) => info.getValue() || "-" 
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
              title="Chỉnh sửa cấu hình ghép xe"
            >
              <Edit2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Sửa</span>
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(row.id);
              }}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors shadow-sm cursor-pointer"
              title="Xóa cấu hình ghép xe"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-600" />
              <span>Xóa</span>
            </button>
          </div>
        );
      }
    }),
  ], [onEdit, onRefresh]);

  return (
    <DataTable 
      columns={columns as any} 
      data={data} 
      loading={loading}
      onRowDoubleClick={(row) => onEdit(row)}
      stickyFirstColumns={0}
      minTableWidth="min-w-full"
    />
  );
}
