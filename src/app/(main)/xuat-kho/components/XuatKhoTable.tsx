"use client";
import { usePermissions } from "@/hooks/usePermissions";
import { useMemo, useState } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import { Edit, Trash2, MoreHorizontal } from "lucide-react";
import DataTable from "@/components/ui/DataTable";

const columnHelper = createColumnHelper<any>();

export default function XuatKhoTable({ data, loading, onEdit, onRefresh }: { data: any[], loading: boolean, onEdit: (row: any) => void, onRefresh: () => void }) {
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const { can } = usePermissions();
  const moduleCode = "xuat_kho";

  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa? Thao tác này sẽ cộng lại tồn kho cho vật tư.")) {
      await fetch(`/api/xuat-kho/${id}`, { method: "DELETE" });
      onRefresh();
    }
  };

  const columns = useMemo(() => [
    columnHelper.accessor("vatTu", { header: "Vật tư", cell: (info) => <span className="font-medium text-gray-800">{info.getValue()?.tenVatTu || "-"}</span> }),
    columnHelper.accessor("ngayXuat", { header: "Ngày xuất", cell: (info) => info.getValue() ? new Date(info.getValue()).toLocaleDateString('vi-VN') : "-" }),
    columnHelper.accessor("soLuong", { header: "Số lượng", cell: (info) => info.getValue()?.toLocaleString() || "-" }),
    columnHelper.accessor("xe", { header: "Biển số xe", cell: (info) => <span className="font-medium text-gray-800">{info.getValue()?.bienSoXe || "-"}</span> }),
    columnHelper.accessor("nguoiNhan", { header: "Người nhận", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("lyDoXuat", { header: "Lý do xuất", cell: (info) => info.getValue() || "-" }),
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

