"use client";

import { useState, useEffect, useMemo } from "react";
import { usePermissions } from "@/hooks/usePermissions";
import { Plus, Search, Edit, Trash2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import LuongLaiXeFormModal from "./components/LuongLaiXeFormModal";

export default function LuongLaiXePage() {
  const { can } = usePermissions();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/luong-lai-xe?search=${encodeURIComponent(search)}`);
      if (res.status === 403) {
        setLoading(false);
        return;
      }
      const json = await res.json();
      setData(json.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchData, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const handleDelete = async (id: number) => {
    if (!confirm("Bạn có chắc chắn muốn xóa?")) return;
    try {
      await fetch(`/api/luong-lai-xe/${id}`, { method: "DELETE" });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const columns = useMemo(() => [
    
    { accessorKey: "taiXeId", header: "Tài xế", cell: (info: any) => info.row.original.taiXe?.hoTen },
    { accessorKey: "thangLuong", header: "Tháng", cell: (info: any) => info.getValue() },
    { accessorKey: "luongCoBan", header: "Lương CB", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "tongThu", header: "Tổng thu", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "tongChi", header: "Tổng chi", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "tamUngTruLuong", header: "Tạm ứng trừ", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "thucLinh", header: "Thực lĩnh", cell: (info: any) => <strong className="text-blue-600">{info.getValue()?.toLocaleString("vi-VN")} đ</strong> },
    { accessorKey: "trangThai", header: "Trạng thái", cell: (info: any) => {
      const val = info.getValue();
      return (
        <span className={"px-2 py-1 text-xs rounded-full " + (
          val === 'chua_thanh_toan' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'
        )}>
          {val === 'chua_thanh_toan' ? 'Chưa thanh toán' : 'Đã thanh toán'}
        </span>
      );
    }},
    {
      id: "actions",
      header: "Thao tác",
      cell: (info: any) => {
        const item = info.row.original;
        return (
          <div className="flex items-center justify-center gap-2">
            <button 
              onClick={(e) => { 
                e.stopPropagation();
                setSelectedItem(item); 
                setIsModalOpen(true); 
              }} 
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors shadow-sm cursor-pointer"
              title="Chỉnh sửa"
            >
              <Edit className="w-3.5 h-3.5 text-blue-600" />
              <span>Sửa</span>
            </button>
            <button 
              onClick={(e) => { 
                e.stopPropagation();
                handleDelete(item.id); 
              }} 
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md transition-colors shadow-sm cursor-pointer"
              title="Xóa"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-600" />
              <span>Xóa</span>
            </button>
          </div>
        );
      }
    }], [can]);

  return (
    <div className="pb-12 space-y-6">
      <PageHeader title="Lương lái xe">
        <div className="relative">
          <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm kiếm..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 pr-4 py-2 border rounded-md text-sm outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
        {can("luong_lai_xe", "them") && (
          <button onClick={() => { setSelectedItem(null); setIsModalOpen(true); }} className="bg-primary-600 text-white px-4 py-2 rounded-md flex items-center gap-2 hover:bg-primary-700 text-sm font-medium transition-colors">
            <Plus className="w-4 h-4" />
            Thêm mới
          </button>
        )}
      </PageHeader>

      <div className="px-6">
        <DataTable data={data} columns={columns} loading={loading} />
      </div>

      {isModalOpen && (
        <LuongLaiXeFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => { setIsModalOpen(false); fetchData(); }}
          initialData={selectedItem}
        />
      )}
    </div>
  );
}
