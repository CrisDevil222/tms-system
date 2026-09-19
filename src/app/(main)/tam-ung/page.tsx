"use client";

import { useState, useEffect, useMemo } from "react";
import { usePermissions } from "@/hooks/usePermissions";
import { Plus, Search, Edit, Trash2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import DataTable from "@/components/ui/DataTable";
import TamUngFormModal from "./components/TamUngFormModal";

export default function TamUngPage() {
  const { can } = usePermissions();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/tam-ung?search=${encodeURIComponent(search)}`);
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
      await fetch(`/api/tam-ung/${id}`, { method: "DELETE" });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const columns = useMemo(() => [
    
    { accessorKey: "doiTuong", header: "Đối tượng", cell: (info: any) => info.getValue() === 'tai_xe' ? 'Tài xế' : info.getValue() === 'nhan_vien' ? 'Nhân viên' : 'Khác' },
    { accessorKey: "tenNguoiNhan", header: "Người nhận", cell: (info: any) => info.row.original.doiTuong === 'tai_xe' ? info.row.original.taiXe?.hoTen : info.getValue() },
    { accessorKey: "ngayTamUng", header: "Ngày tạm ứng", cell: (info: any) => new Date(info.getValue()).toLocaleDateString("vi-VN") },
    { accessorKey: "soTien", header: "Số tiền", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    { accessorKey: "lyDo", header: "Lý do", cell: (info: any) => info.getValue() },
    { accessorKey: "trangThai", header: "Trạng thái", cell: (info: any) => {
      const val = info.getValue();
      return (
        <span className={"px-2 py-1 text-xs rounded-full " + (
          val === 'chua_hoan_ung' ? 'bg-red-100 text-red-600' : 
          val === 'mot_phan' ? 'bg-yellow-100 text-yellow-600' : 
          'bg-green-100 text-green-600'
        )}>
          {val === 'chua_hoan_ung' ? 'Chưa hoàn' : val === 'mot_phan' ? 'Một phần' : 'Đã hoàn'}
        </span>
      );
    }},
    { accessorKey: "soTienDaHoan", header: "Đã hoàn", cell: (info: any) => info.getValue()?.toLocaleString("vi-VN") + " đ" },
    {
      id: "actions",
      header: "",
      cell: (info: any) => {
        const item = info.row.original;
        return (
          <div className="flex gap-2 justify-end">
            {can("tam_ung", "sua") && (
              <button onClick={() => { setSelectedItem(item); setIsModalOpen(true); }} className="p-1 text-blue-600 hover:bg-blue-50 rounded">
                <Edit className="w-4 h-4" />
              </button>
            )}
            {can("tam_ung", "xoa") && (
              <button onClick={() => handleDelete(item.id)} className="p-1 text-red-600 hover:bg-red-50 rounded">
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      }
    }
  ], [can]);

  return (
    <div className="pb-12 space-y-6">
      <PageHeader title="Quản lý Tạm ứng">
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
        {can("tam_ung", "them") && (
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
        <TamUngFormModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => { setIsModalOpen(false); fetchData(); }}
          initialData={selectedItem}
        />
      )}
    </div>
  );
}
