"use client";

import { useState, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import DieuXeFormModal from "./components/DieuXeFormModal";
import { createColumnHelper } from "@tanstack/react-table";
import { Search, Loader2, Truck, Filter } from "lucide-react";
import { format } from "date-fns";
import clsx from "clsx";
import StatusBadge, { StatusType } from "@/components/ui/StatusBadge";

const columnHelper = createColumnHelper<any>();

const TRANG_THAI_STATUS: Record<string, StatusType> = {
  "chua_gan_xe": "warning",
  "da_gan_xe": "info",
  "dang_van_chuyen": "info",
  "cat_mooc_ha_cont": "info",
  "hoan_tat": "success",
  "huy": "danger",
};

const TRANG_THAI_LABELS: Record<string, string> = {
  "chua_gan_xe": "Chưa gán xe",
  "da_gan_xe": "Đã gán xe",
  "dang_van_chuyen": "Đang vận chuyển",
  "cat_mooc_ha_cont": "Cắt mooc hạ cont",
  "hoan_tat": "Hoàn tất",
  "huy": "Hủy",
};


export default function DieuXePage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [ganXeFilter, setGanXeFilter] = useState("chua_gan_xe");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/lo-hang?ganXeFilter=${ganXeFilter}&search=${encodeURIComponent(search)}`);
      const json = await res.json();
      if (json.data) setData(json.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 400);
    return () => clearTimeout(timer);
  }, [search, ganXeFilter]);

  const columns = [
        columnHelper.accessor("maLo", { 
      header: "Mã lô", 
      cell: (info) => <span className="font-semibold text-blue-600 font-mono">{info.getValue()}</span> 
    }),
    columnHelper.accessor("trangThai", { 
      header: "Trạng thái", 
      cell: (info) => {
        const val = info.getValue() as string;
        return (
          <StatusBadge 
            status={TRANG_THAI_STATUS[val] || "default"} 
            label={TRANG_THAI_LABELS[val] || val} 
          />
        );
      }
    }),
    columnHelper.accessor("tenHangHoa", { 
      header: "Hàng hóa", 
      cell: (info) => (
        <span className="font-medium text-slate-700 whitespace-nowrap max-w-[200px] overflow-hidden text-ellipsis block" title={info.getValue() || ""}>
          {info.getValue() || "-"}
        </span>
      )
    }),
    columnHelper.accessor("tenKhachHang", { 
      header: "Khách hàng", 
      cell: (info) => <span className="font-medium text-slate-800 whitespace-nowrap">{info.getValue() || "-"}</span> 
    }),
    columnHelper.accessor("ngayKeoVe", { 
      header: "Ngày kéo về", 
      cell: (info) => <span className="whitespace-nowrap">{info.getValue() ? format(new Date(info.getValue()), "dd/MM/yyyy") : "-"}</span>
    }),
    columnHelper.accessor("loaiCont", { 
      header: "Loại Cont", 
      cell: (info) => <span className="whitespace-nowrap font-medium text-slate-700">{info.getValue() || "-"}</span> 
    }),
    columnHelper.accessor("diemDongTraHang", { 
      header: "Điểm đóng trả", 
      cell: (info) => (
        <div className="max-w-[420px] min-w-[280px] overflow-hidden text-ellipsis whitespace-nowrap text-slate-700" title={info.getValue() || ""}>
          {info.getValue() || "-"}
        </div>
      )
    }),
    // Additional columns when viewing assigned
    ...(ganXeFilter !== "chua_gan_xe" ? [
      columnHelper.accessor("xe.bienSoXe", { 
        header: "Xe", 
        cell: (info) => <span className="whitespace-nowrap font-medium">{info.row.original.xe?.bienSoXe || "-"}</span> 
      }),
      columnHelper.accessor("romooc.bienSoRoMooc", { 
        header: "Rơ-mooc", 
        cell: (info) => <span className="whitespace-nowrap font-medium">{info.row.original.romooc?.bienSoRoMooc || "-"}</span> 
      }),
      columnHelper.accessor("laiXeName", { 
        header: "Tài xế", 
        cell: (info) => <span className="whitespace-nowrap">{info.getValue() || "-"}</span> 
      }),
    ] : []),
    columnHelper.display({
      id: "actions",
      header: "Thao tác",
      cell: (info) => {
        const isAssigned = info.row.original.trangThai !== "chua_gan_xe";
        return (
          <button 
            onClick={() => { setEditingData(info.row.original); setIsModalOpen(true); }}
            className={clsx(
              "px-3 py-1.5 text-white rounded-md text-xs font-semibold flex items-center shadow-sm transition-all hover:shadow cursor-pointer select-none whitespace-nowrap",
              isAssigned 
                ? "bg-amber-600 hover:bg-amber-700 active:bg-amber-800" 
                : "bg-blue-600 hover:bg-blue-700 active:bg-blue-800"
            )}
            title={isAssigned ? "Sửa thông tin gán xe" : "Gán xe cho lô hàng"}
          >
            <Truck className="w-3.5 h-3.5 mr-1.5" />
            <span>{isAssigned ? "Sửa gán xe" : "Gán xe"}</span>
          </button>
        );
      }
    }),
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <PageHeader 
        title="Điều xe" 
        breadcrumbs={[
          { label: "Điều hành", href: "#" },
          { label: "Điều xe" }
        ]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-200 mb-6 flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <div className="text-sm text-gray-500 font-medium">Số lô hàng hiển thị</div>
            <div className="text-2xl font-bold text-gray-900">{data.length}</div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex gap-4 items-center">
              <div className="flex items-center text-gray-600 gap-2">
                 <Filter className="w-4 h-4" />
                 <span className="text-sm font-medium">Lọc:</span>
              </div>
              <select 
                value={ganXeFilter} 
                onChange={e => setGanXeFilter(e.target.value)}
                className="px-3 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-sm bg-white cursor-pointer"
              >
                <option value="chua_gan_xe">Chưa gán xe</option>
                <option value="da_gan_xe">Đã gán xe</option>
                <option value="tat_ca">Tất cả</option>
              </select>
            </div>
            
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Tìm kiếm..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none transition text-sm"
              />
            </div>
          </div>

          <div className="p-0">
            {loading ? (
              <div className="py-12 flex justify-center text-gray-400">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : (
              <DataTable 
                columns={columns as any} 
                data={data} 
                minTableWidth="min-w-[1350px]"
                onRowDoubleClick={(row) => {
                  setEditingData(row);
                  setIsModalOpen(true);
                }}
              />
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <DieuXeFormModal 
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={loadData}
          initialData={editingData}
        />
      )}
    </div>
  );
}
