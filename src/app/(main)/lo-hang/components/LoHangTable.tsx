"use client";
import { usePermissions } from "@/hooks/usePermissions";

import { useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { MoreHorizontal, Edit, Trash2, Printer, Eye, Link as LinkIcon, Scissors, Search } from "lucide-react";
import clsx from "clsx";
import DataTable from "@/components/ui/DataTable";
import StatusBadge, { StatusType } from "@/components/ui/StatusBadge";

type LoHangType = {
  id: number;
  ngayKeoVe: string | null;
  gioHenLay: string | null;
  saleName: string | null;
  maKhachHang: string | null;
  tenKhachHang: string | null;
  maChuyenGhep: string | null;
  trangThai: string;
  tenHangHoa: string;
  maLo: string;
  loaiCont: string | null;
  loaiXeYeuCau: string | null;
  [key: string]: any;
};

const columnHelper = createColumnHelper<LoHangType>();

const TRANG_THAI_STATUS: Record<string, StatusType> = {
  "chua_gan_xe": "warning",
  "da_gan_xe": "info",
  "dang_van_chuyen": "info",
  "cat_mooc_ha_cont": "info",
  "hoan_tat": "success",
  "huy": "danger",
};

const TRANG_THAI_LABELS: any = {
  "chua_gan_xe": "Chưa gán xe",
  "da_gan_xe": "Đã gán xe",
  "dang_van_chuyen": "Đang vận chuyển",
  "cat_mooc_ha_cont": "Cắt mooc hạ cont",
  "hoan_tat": "Hoàn tất",
  "huy": "Hủy",
};

export default function LoHangTable({ data, loading, onEdit, onView, onRefresh, onRowClick, selectedRowId, isCompact, onDelete, onPrint }: { data: any[], loading: boolean, onEdit: (row: any) => void, onView: (id: number) => void, onRefresh: () => void, onRowClick?: (row: any) => void, selectedRowId?: number, isCompact?: boolean, onDelete?: (id: number) => void, onPrint?: (id: number) => void }) {
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);

  const handleDelete = async (id: number) => {
    if (confirm("Bạn có chắc chắn muốn xóa lô hàng này?")) {
      const res = await fetch(`/api/lo-hang/${id}`, { method: "DELETE" });
      if (res.status === 403) {
        const json = await res.json();
        alert(json.error || "Bạn không có quyền thực hiện thao tác này");
        return;
      }
      if (res.ok) onRefresh();
    }
  };

  const handlePrint = async (id: number) => {
    try {
      const tplRes = await fetch("/api/mau-don-phieu");
      const tplData = await tplRes.json();
      const firstTemplate = tplData.data?.find((t:any) => t.loaiMau === "lenh_van_chuyen");
      
      if (!firstTemplate) {
        alert("Chưa có mẫu in lệnh vận chuyển nào trong hệ thống.");
        return;
      }

      const res = await fetch("/api/render-document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: firstTemplate.id,
          entityType: "LoHang",
          entityId: id,
        })
      });

      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      } else {
        alert("Lỗi khi render PDF");
      }
    } catch (e) {
      alert("Lỗi khi render PDF");
    }
  };

  const columns = [
    columnHelper.accessor("id", {
      header: "STT",
      cell: (info) => info.row.index + 1,
    }),
    columnHelper.accessor("ngayKeoVe", {
      header: "Ngày kế hoạch",
      cell: (info) => info.getValue() ? format(new Date(info.getValue() as string), "dd/MM/yyyy") : "-",
    }),
    columnHelper.accessor("gioHenLay", {
      header: "Giờ kế hoạch",
      cell: (info) => info.getValue() || "-",
    }),
    columnHelper.accessor("saleName", {
      header: "Sale",
      cell: (info) => info.getValue() || "-",
    }),
    columnHelper.accessor("tenKhachHang", {
      header: "Tên KH", // Show write-short name
      cell: (info) => <div className="font-medium">{info.getValue() || "-"}</div>,
    }),
    columnHelper.accessor("trangThai", {
      header: "Trạng thái",
      cell: (info) => {
        const val = info.getValue() as string;
        const status = TRANG_THAI_STATUS[val] || "default";
        return (
          <StatusBadge status={status} label={TRANG_THAI_LABELS[val] || val} />
        );
      },
    }),
    columnHelper.accessor("tenHangHoa", {
      header: "Hàng hóa",
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor("maLo", {
      header: "Mã lô",
      cell: (info) => <a href="#" className="text-blue-600 hover:underline">{info.getValue()}</a>,
    }),
    columnHelper.accessor("loaiCont", {
      header: "Loại Cont",
      cell: (info) => info.getValue() || "-",
    }),
    columnHelper.accessor("loaiXeYeuCau", {
      header: "Loại xe",
      cell: (info) => info.getValue() === "xe_dau_keo" ? "Xe đầu kéo" : info.getValue() === "xe_tai" ? "Xe tải" : "-",
    }),
    columnHelper.display({
      id: "actions",
      header: "Thao tác",
      cell: (info) => {
        const row = info.row.original;
        const isOpen = openDropdownId === row.id;
        
        return (
          <div className="relative">
            <button
              onClick={() => setOpenDropdownId(isOpen ? null : row.id)}
              className="p-2 hover:bg-gray-100 rounded-full"
            >
              <MoreHorizontal className="w-5 h-5 text-gray-500" />
            </button>
            
            {isOpen && (
              <>
                <div 
                  className="fixed inset-0 z-10"
                  onClick={() => setOpenDropdownId(null)}
                />
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg z-20 border py-1">
                  <button
                    onClick={() => {
                      onEdit(row);
                      setOpenDropdownId(null);
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <Edit className="w-4 h-4 mr-2" /> Chỉnh sửa </button>
                  
                  <button
                    onClick={() => {
                      onView(row.id);
                      setOpenDropdownId(null);
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <Eye className="w-4 h-4 mr-2" /> Xem chi tiết </button>
                  
                  <button
                    onClick={() => {
                      onPrint ? onPrint(row.id) : handlePrint(row.id);
                      setOpenDropdownId(null);
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-blue-600 hover:bg-gray-100"
                  >
                    <Printer className="w-4 h-4 mr-2" /> In lệnh </button>

                  <button
                    onClick={() => {
                      onDelete ? onDelete(row.id) : handleDelete(row.id);
                      setOpenDropdownId(null);
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                  >
                    <Trash2 className="w-4 h-4 mr-2" /> Xóa </button>
                </div>
              </>
            )}
          </div>
        );
      },
    }),
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });
  
  // Custom row styling based on date to visually group them
  const getRowClassName = (row: any, index: number, rows: any[]) => {
     // A simple approach is alternate colors based on changing ngayKeoVe values
     const currentDate = row.original.ngayKeoVe ? row.original.ngayKeoVe.split('T')[0] : null;
     
     // We compute a stable color index for the date
     let colorIdx = 0;
     for (let i = 0; i < index; i++) {
        const prevDate = rows[i].original.ngayKeoVe ? rows[i].original.ngayKeoVe.split('T')[0] : null;
        const curDate = rows[i+1].original.ngayKeoVe ? rows[i+1].original.ngayKeoVe.split('T')[0] : null;
        if (prevDate !== curDate) colorIdx++;
     }
     
     return colorIdx % 2 === 0 ? "bg-white" : "bg-gray-50/50";
  };

  return (
    <div className="w-full rounded-lg border border-gray-200 bg-white">
      <table className={clsx("w-full text-left", isCompact ? "text-xs" : "text-sm")}>
        <thead className="bg-gray-50 text-gray-700 border-b">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th key={header.id} className={clsx("font-medium", isCompact ? "px-2 py-1.5" : "px-4 py-3")}>
                  {header.isPlaceholder
                    ? null
                    : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-gray-100">
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-gray-500">
                <div className="flex items-center justify-center">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600 mr-2"></div>
                  Đang tải dữ liệu...
                </div>
              </td>
            </tr>
          ) : table.getRowModel().rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-gray-500">
                Không có dữ liệu
              </td>
            </tr>
          ) : (
            table.getRowModel().rows.map((row, index) => (
              <tr key={row.id} className={clsx("transition-colors cursor-pointer", row.original.id === selectedRowId ? "bg-blue-100" : (getRowClassName(row, index, table.getRowModel().rows) + " hover:bg-blue-50/50"))} onClick={() => onRowClick && onRowClick(row.original)}>
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className={clsx(isCompact ? "px-2 py-1.5" : "px-4 py-2")}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}