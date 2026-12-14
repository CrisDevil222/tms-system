"use client";
import { usePermissions } from "@/hooks/usePermissions";

import { useState, useEffect } from "react";
import { Plus, Search } from "lucide-react";
import RoMoocTable from "./components/RoMoocTable";
import RoMoocFormModal from "./components/RoMoocFormModal";
import PageHeader from "@/components/ui/PageHeader";
import CatalogExcelImportButton from "@/components/ui/CatalogExcelImportButton";

export default function RoMoocPage() { 
  const { can } = usePermissions();

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/ro-mooc?search=${encodeURIComponent(search)}`);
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
    // Basic debounce for page level search
    const timer = setTimeout(() => {
      fetchData();
    }, 500);
  return () => clearTimeout(timer);
  }, [search]); // Ensure fetchData is not a dependency if it changes on every render

  const handleOpenAdd = () => {
    setSelectedItem(null);
    setIsFormOpen(true);
  };

  const handleEdit = (item: any) => {
    if (!can("romooc", "sua")) return;
    setSelectedItem(item);
    setIsFormOpen(true);
  };


  if (accessDenied) {
    return (
      <div className="pb-12 space-y-6">
        <PageHeader title="Rơ-mooc" />
        <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-md shadow-sm">
          <div className="flex-shrink-0">
            <svg className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
          <div className="ml-4">
            <h3 className="text-lg font-medium text-red-800">Truy cập bị từ chối</h3>
            <div className="mt-2 text-red-700">
              <p>Bạn không có quyền xem dữ liệu này. Vui lòng liên hệ Admin để được cấp quyền.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-12">
      <PageHeader 
        title="Danh sách Rơ-mooc"
        breadcrumbs={[
          { label: "Tổng quan", href: "/" },
          { label: "Danh sách Rơ-mooc" }
        ]}
      >
        {can("romooc", "them") && (
          <div className="flex items-center gap-2">
            <CatalogExcelImportButton entity="ro-mooc" onSuccess={fetchData} />
            <button 
              onClick={handleOpenAdd}
              className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg flex items-center font-medium shadow-sm transition"
            >
              <Plus className="w-5 h-5 mr-1" />
              Thêm mới
            </button>
          </div>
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

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 ">
          <RoMoocTable 
            data={data} 
            loading={loading} 
            onEdit={handleEdit}
            onRefresh={fetchData}
          />
        </div>
      </div>

      {isFormOpen && (
        <RoMoocFormModal 
          isOpen={isFormOpen} 
          onClose={() => setIsFormOpen(false)} 
          initialData={selectedItem}
          onSuccess={fetchData}
        />
      )}
    </div>
  );
}

