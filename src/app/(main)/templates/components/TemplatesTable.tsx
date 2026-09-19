"use client";
import { usePermissions } from "@/hooks/usePermissions";

import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { format } from "date-fns";
import { Edit, Eye, Trash2 } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";

type TemplateType = {
  id: number;
  tenMau: string;
  loaiMau: string;
  currentVersion: number;
  trangThaiKichHoat: boolean;
  updatedAt: string;
};

const columnHelper = createColumnHelper<TemplateType>();

export default function TemplatesTable({ data, loading, onRefresh }: { data: TemplateType[], loading: boolean, onRefresh: () => void }) {
  const [toggling, setToggling] = useState<number | null>(null);

  const handleToggle = async (id: number, currentStatus: boolean) => {
    setToggling(id);
    try {
      await fetch(`/api/mau-don-phieu/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trangThaiKichHoat: !currentStatus })
      });
      onRefresh();
    } catch (e) {
      alert("Lỗi khi cập nhật trạng thái");
    } finally {
      setToggling(null);
    }
  };

  const columns = [
    columnHelper.accessor("id", {
      header: "ID",
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor("tenMau", {
      header: "Tên mẫu in",
      cell: (info) => <span className="font-medium text-gray-800">{info.getValue()}</span>,
    }),
    columnHelper.accessor("loaiMau", {
      header: "Loại mẫu",
      cell: (info) => {
        const val = info.getValue();
        let status: any = "default";
        if (val === "lenh_van_chuyen") status = "info";
        if (val === "bien_ban_giao_nhan") status = "warning";
        
        return (
          <StatusBadge status={status} label={val} />
        );
      },
    }),
    columnHelper.accessor("currentVersion", {
      header: "Phiên bản",
      cell: (info) => <span className="px-2 py-1 bg-gray-100 rounded text-xs">v{info.getValue()}</span>,
    }),
    columnHelper.accessor("trangThaiKichHoat", {
      header: "Kích hoạt",
      cell: (info) => {
        const val = info.getValue();
        const id = info.row.original.id;
        const isToggling = toggling === id;
        return (
          <button 
            onClick={() => handleToggle(id, val)}
            disabled={isToggling}
            className={clsx(
              "relative inline-flex h-5 w-9 items-center rounded-full transition-colors",
              val ? "bg-green-500" : "bg-gray-300",
              isToggling && "opacity-50 cursor-wait"
            )}
          >
            <span
              className={clsx(
                "inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform",
                val ? "translate-x-5" : "translate-x-1"
              )}
            />
          </button>
        );
      },
    }),
    columnHelper.accessor("updatedAt", {
      header: "Cập nhật lần cuối",
      cell: (info) => format(new Date(info.getValue()), "dd/MM/yyyy HH:mm"),
    }),
    columnHelper.display({
      id: "actions",
      header: "Thao tác",
      cell: (info) => {
        const id = info.row.original.id;
        return (
          <div className="flex gap-2 justify-end">
            <Link 
              href={`/templates/${id}`}
              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition"
              title="Sửa mẫu"
            >
              <Edit className="w-4 h-4" />
            </Link>
            <button className="p-1.5 text-gray-500 hover:bg-gray-100 rounded transition" title="Xem lịch sử">
              <Eye className="w-4 h-4" />
            </button>
          </div>
        );
      }
    }),
  ];

  return (
    <DataTable 
      columns={columns as any}
      data={data}
      loading={loading}
      emptyMessage="Chưa có mẫu in nào."
    />
  );
}

