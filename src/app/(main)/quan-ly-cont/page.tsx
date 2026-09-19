"use client";

import { useState, useEffect } from "react";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import HaContFormModal from "./components/HaContFormModal";
import HistoryModal from "./components/HistoryModal";
import { createColumnHelper } from "@tanstack/react-table";
import { Search, Loader2, Scissors, History } from "lucide-react";
import { format } from "date-fns";

const columnHelper = createColumnHelper<any>();

export default function QuanLyContPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState<any>(null);
  
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/lo-hang?trangThaiNot=chua_gan_xe&search=${search}`);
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
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const columns = [
    columnHelper.accessor("maLo", { header: "Mã lô", cell: (info) => <span className="font-medium text-gray-800">{info.getValue()}</span> }),
    columnHelper.accessor("tenKhachHang", { header: "Khách hàng", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("loaiCont", { header: "Loại Cont", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("trangThai", { 
      header: "Trạng thái", 
      cell: (info) => {
        const val = info.getValue() as string;
        let status = "default";
        let label = val;
        if (val === "chua_gan_xe") { status = "default"; label = "Chưa gán xe"; }
        if (val === "da_gan_xe") { status = "primary"; label = "Đã gán xe"; }
        if (val === "dang_van_chuyen") { status = "warning"; label = "Đang vận chuyển"; }
        if (val === "cat_mooc_ha_cont") { status = "info"; label = "Cắt mooc/Hạ CONT"; }
        if (val === "hoan_tat") { status = "success"; label = "Hoàn tất"; }
        if (val === "huy") { status = "danger"; label = "Hủy"; }
        return <StatusBadge status={status as any} label={label} />;
      }
    }),
    columnHelper.accessor("laiXeName", { header: "Tài xế", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("baiNang", { header: "Bãi nâng", cell: (info) => info.getValue() || "-" }),
    columnHelper.accessor("thoiGianHaCont", { header: "Thời gian hạ cont", cell: (info) => info.getValue() ? format(new Date(info.getValue()), "dd/MM/yyyy HH:mm") : "-" }),
    columnHelper.display({
      id: "actions",
      header: "Thao tác",
      cell: (info) => {
        const isVanChuyen = info.row.original.trangThai === "dang_van_chuyen";
        return (
          <div className="flex items-center gap-2">
            <button 
              onClick={() => { setHistoryData(info.row.original); setIsHistoryOpen(true); }}
              className="px-2 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-xs flex items-center transition"
            >
              <History className="w-3 h-3 mr-1" />
              Lịch sử
            </button>
            {isVanChuyen && (
              <button 
                onClick={() => { setEditingData(info.row.original); setIsModalOpen(true); }}
                className="px-2 py-1 bg-orange-500 hover:bg-orange-600 text-white rounded text-xs flex items-center transition"
              >
                <Scissors className="w-3 h-3 mr-1" />
                Cắt mooc
              </button>
            )}
          </div>
        )
      }
    }),
  ];

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <PageHeader 
        title="Quản lý CONT" 
        breadcrumbs={[
          { label: "Điều hành", href: "#" },
          { label: "Quản lý CONT" }
        ]}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Tìm kiếm mã lô, KH..." 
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
              <DataTable columns={columns} data={data} />
            )}
          </div>
        </div>
      </div>

      <HaContFormModal 
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={editingData}
        onSuccess={loadData}
      />
      
      <HistoryModal 
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        initialData={historyData}
      />
    </div>
  );
}

