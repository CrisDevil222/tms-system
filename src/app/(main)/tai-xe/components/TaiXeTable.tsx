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

type TaiXeType = any;
const columnHelper = createColumnHelper<TaiXeType>();

export default function TaiXeTable({ data, loading, onEdit, onRefresh }: { data: any[], loading: boolean, onEdit: (row: any) => void, onRefresh: () => void }) {
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa?")) {
      await fetch(`/api/tai-xe/${id}`, { method: "DELETE" });
      onRefresh();
    }
  };

  const columns = useMemo(() => [
    columnHelper.accessor("hoTen", { header: "Họ tên đầy đủ", cell: (info) => <span className="font-medium text-gray-800">{info.getValue()}</span> }),
    columnHelper.accessor("soCCCD", { header: "Số CCCD", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("soGPLX", { header: "Số GPLX", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("hangGPLX", { header: "Hạng", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("ngayHetHanGPLX", {
      header: "Ngày HH GPLX",
      cell: (info) => {
        const val = info.getValue() as string;
        const canhBao = info.row.original.canhBaoGPLX;
        if (!val) return "-";
        return <span className={clsx(canhBao && "text-red-600 font-bold")}>{format(new Date(val), "dd/MM/yyyy")}</span>;
      }
    }),
    columnHelper.accessor("soDienThoai", { header: "Số điện thoại", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("trangThai", {
      header: "Trạng thái",
      cell: (info) => {
        const val = info.getValue() as string;
        let status = "default";
        let label = val;
        if (val === "dang_lam_viec") { status = "success"; label = "Đang làm việc"; }
        if (val === "nghi_viec") { status = "danger"; label = "Nghỉ việc"; }
        return <StatusBadge status={status as any} label={label} />;
      }
    }),
    columnHelper.accessor("soHopDongLaoDong", { header: "Số HĐLĐ", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("ngayHetHanHopDong", {
      header: "Ngày HH HĐ",
      cell: (info) => {
        const val = info.getValue() as string;
        const canhBao = info.row.original.canhBaoHopDong;
        if (!val) return "-";
        return <span className={clsx(canhBao && "text-red-600 font-bold")}>{format(new Date(val), "dd/MM/yyyy")}</span>;
      }
    }),
    columnHelper.accessor("soBaoHiemXaHoi", { header: "Số BHXH", cell: (info) => info.getValue() || "-" }),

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

