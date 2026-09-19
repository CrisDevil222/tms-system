"use client";
import { usePermissions } from "@/hooks/usePermissions";
import { useState, useEffect } from "react";
import { Plus, Search } from "lucide-react";
import GiaCuocVoContTable from "./components/GiaCuocVoContTable";
import GiaCuocVoContFormModal from "./components/GiaCuocVoContFormModal";
import PageHeader from "@/components/ui/PageHeader";

export default function GiaCuocVoContPage() { 
  const { can } = usePermissions();
  const moduleCode = "gia_cuoc_vo_cont";

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/gia-cuoc-vo-cont?search=${encodeURIComponent(search)}`);
      if (res.status === 403) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }
      setAccessDenied(false);
      const json = await res.json();
      setData(json.data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenAdd = () => {
    setSelectedItem(null);
    setIsFormOpen(true);
  };

  const handleEdit = (item: any) => {
    setSelectedItem(item);
    setIsFormOpen(true);
  };

  if (accessDenied) {
    return (
      <div className="pb-12 space-y-6">
        <PageHeader title="Danh sách Giá cước vỏ container" />
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-md shadow-sm">
          <div className="ml-4">
            <h3 className="text-lg font-medium text-red-800">Truy cập bị từ chối</h3>
            <p className="mt-2 text-red-700">Bạn không có quyền xem dữ liệu này.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-12">
      <PageHeader 
        title="Danh sách Giá cước vỏ container"
        breadcrumbs={[
          { label: "Danh mục", href: "#" },
          { label: "Giá cước vỏ container" }
        ]}
      >
        {can(moduleCode, "them") && (
          <button 
            onClick={handleOpenAdd}
            className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center font-medium shadow-sm transition"
          >
            <Plus className="w-5 h-5 mr-1" />
            Thêm mới
          </button>
        )}
      </PageHeader>

      <div className="p-6">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-wrap gap-4 items-center">
          <div className="relative flex-1 min-w-[250px]">
            <Search className="w-5 h-5 absolute left-3 top-2.5 text-gray-400" />
            <input 
              type="text" 
              placeholder="Tìm kiếm..." 
              className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 outline-none"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <GiaCuocVoContTable 
            data={data} 
            loading={loading} 
            onEdit={handleEdit}
            onRefresh={fetchData}
          />
        </div>
      </div>

      <GiaCuocVoContFormModal 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        initialData={selectedItem}
        onSuccess={fetchData}
      />
    </div>
  );
}

