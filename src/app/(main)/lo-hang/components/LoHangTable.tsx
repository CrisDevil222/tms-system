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
  saleName: string | null;
  tenKhachHang: string | null;
  maChuyenGhep: string | null;
  trangThai: string;
  tenHangHoa: string;
  maLo: string;
  loaiCont: string | null;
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

export default function LoHangTable({ data, loading, onEdit, onView, onRefresh }: { data: any[], loading: boolean, onEdit: (row: any) => void, onView: (id: number) => void, onRefresh: () => void }) {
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
      header: "Ngày kéo về",
      cell: (info) => info.getValue() ? format(new Date(info.getValue() as string), "dd/MM/yyyy HH:mm") : "-",
    }),
    columnHelper.accessor("saleName", {
      header: "Sale",
      cell: (info) => info.getValue() || "-",
    }),
    columnHelper.accessor("tenKhachHang", {
      header: "Khách hàng",
      cell: (info) => <div className="font-medium">{info.getValue() || "-"}</div>,
    }),
    columnHelper.accessor("maChuyenGhep", {
      header: "Mã chuyển ghép",
      cell: (info) => info.getValue() || "-",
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
                    <Edit className="w-4 h-4 mr-2" />
                    Chỉnh sửa
                  </button>
                  
                  <button
                    onClick={() => {
                      onView(row.id);
                      setOpenDropdownId(null);
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Xem chi tiết
                  </button>
                  
                  <button
                    onClick={() => {
                      handlePrint(row.id);
                      setOpenDropdownId(null);
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-blue-600 hover:bg-gray-100"
                  >
                    <Printer className="w-4 h-4 mr-2" />
                    In lệnh
                  </button>

                  <button
                    onClick={() => {
                      handleDelete(row.id);
                      setOpenDropdownId(null);
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Xóa
                  </button>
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

  return <DataTable columns={columns} data={data} loading={loading} />;
}

