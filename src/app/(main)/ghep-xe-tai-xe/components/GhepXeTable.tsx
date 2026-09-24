"use client";
import { useMemo, useState } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { Edit, Trash2, MoreHorizontal } from "lucide-react";
import DataTable from "@/components/ui/DataTable";

const columnHelper = createColumnHelper<any>();

export default function GhepXeTable({ data, loading, onEdit, onRefresh }: { data: any[], loading: boolean, onEdit: (row: any) => void, onRefresh: () => void }) {
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa bản ghi này?")) {
      await fetch(`/api/ghep-xe-tai-xe/${id}`, { method: "DELETE" });
      onRefresh();
    }
  };

  const columns = useMemo(() => [
    columnHelper.accessor("xe.bienSoXe", { header: "Biển số xe", cell: (info) => <span className="font-bold text-gray-800">{info.getValue() || "-"}</span> }),
    columnHelper.accessor("romooc.bienSoRoMooc", { header: "Rơ-mooc đang ghép", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("taiXe.hoTen", { header: "Tài xế đang phụ trách", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("ghiChu", { header: "Ghi chú", cell: (info) => info.getValue() || "-" }),
    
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
                <div className="fixed inset-0 z-10" onClick={() => setOpenDropdownId(null)} />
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
      }
    }),
  ], [openDropdownId, onEdit, onRefresh]);

  return <DataTable columns={columns as any} data={data} loading={loading} />;
}
