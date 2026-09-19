"use client";
import { usePermissions } from "@/hooks/usePermissions";
import { useMemo, useState } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { Edit, Trash2, MoreHorizontal } from "lucide-react";
import DataTable from "@/components/ui/DataTable";

const columnHelper = createColumnHelper<any>();

export default function TyGiaTienTeTable({ data, loading, onEdit, onRefresh }: { data: any[], loading: boolean, onEdit: (row: any) => void, onRefresh: () => void }) {
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const { can } = usePermissions();
  const moduleCode = "ty_gia_tien_te";

  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa?")) {
      await fetch(`/api/ty-gia-tien-te/${id}`, { method: "DELETE" });
      onRefresh();
    }
  };

  const columns = useMemo(() => [
    columnHelper.accessor("loaiTienTe", { header: "Loại tiền tệ", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("donViQuyDoi", { header: "Đơn vị quy đổi", cell: (info) => info.getValue() || "VND" }),
    columnHelper.accessor("tyGia", { 
      header: "Tỷ giá", 
      cell: (info) => {
        const row = info.row.original;
        const val = info.getValue();
        if (!val) return "-";
        return `1 ${row.loaiTienTe || "?"} = ${val.toLocaleString()} ${row.donViQuyDoi || "VND"}`;
      } 
    }),
    columnHelper.accessor("ngayApDung", { header: "Ngày áp dụng", cell: (info) => info.getValue() ? new Date(info.getValue()).toLocaleDateString('vi-VN') : "-" }),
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

