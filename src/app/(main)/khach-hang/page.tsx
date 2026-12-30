"use client";

import { useState, useEffect, useCallback } from "react";
import PageHeader from "@/components/ui/PageHeader";
import CatalogExcelImportButton from "@/components/ui/CatalogExcelImportButton";
import KhachHangFormModal from "./components/KhachHangFormModal";
import { usePermissions } from "@/hooks/usePermissions";
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Building2,
  MapPin,
  FileText,
  Mail,
  Hash,
} from "lucide-react";

interface KhachHangRow {
  id: number;
  maKhachHang?: string | null;
  tenKhachHang?: string | null;
  maSoThue?: string | null;
  diaChi?: string | null;
  diaChiGiaoHangChinh?: string | null;
  soHopDongKinhTe?: string | null;
  email?: string | null;
  sdt?: string | null;
}

export default function KhachHangPage() {
  const [data, setData] = useState<KhachHangRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState<KhachHangRow | null>(null);
  const { can } = usePermissions();

  const canAdd = can("khach_hang", "them");
  const canEdit = can("khach_hang", "sua");
  const canDelete = can("khach_hang", "xoa");

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/khach-hang?search=${encodeURIComponent(search)}`);
      if (res.status === 403) {
        setAccessDenied(true);
        setData([]);
        return;
      }
      setAccessDenied(false);
      const json = await res.json();
      if (json.data) setData(json.data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 350);
    return () => clearTimeout(timer);
  }, [loadData]);

  const handleDelete = async (id: number) => {
    if (!confirm("Bạn có chắc muốn xóa bản ghi này?")) return;
    try {
      const res = await fetch(`/api/khach-hang/${id}`, { method: "DELETE" });
      if (res.status === 403) {
        const json = await res.json().catch(() => ({}));
        alert(json.error || "Bạn không có quyền thực hiện thao tác này");
        return;
      }
      if (res.ok) loadData();
    } catch (e) {
      console.error(e);
    }
  };

  if (accessDenied) {
    return <div className="p-6 text-red-600 font-medium">Truy cập bị từ chối</div>;
  }

  return (
    <div className="space-y-4 p-3 sm:p-4 md:p-5 w-full">
      <PageHeader title="Quản lý Khách Hàng">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-none sm:w-64 min-w-[180px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm tên, MST, địa chỉ, liên hệ..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          <span className="hidden sm:inline-flex items-center px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold whitespace-nowrap">
            {data.length.toLocaleString("vi-VN")} khách hàng
          </span>

          {canAdd && (
            <>
              <CatalogExcelImportButton entity="khach-hang" onSuccess={loadData} />
              <button
                onClick={() => {
                  setEditingData(null);
                  setIsModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors shadow-sm whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Thêm mới
              </button>
            </>
          )}
        </div>
      </PageHeader>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden w-full">
        {/* Mobile Card View (< md) — Zero horizontal scroll */}
        <div className="md:hidden divide-y divide-slate-100">
          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500 animate-pulse">
              Đang tải dữ liệu...
            </div>
          ) : data.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Không tìm thấy khách hàng nào.
            </div>
          ) : (
            data.map((row) => (
              <div
                key={row.id}
                onClick={() => {
                  if (canEdit) {
                    setEditingData(row);
                    setIsModalOpen(true);
                  }
                }}
                className="p-3.5 space-y-2 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 break-words flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-primary-600 shrink-0" />
                      <span>{row.tenKhachHang || "-"}</span>
                    </div>
                    {row.maSoThue && (
                      <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1 font-mono">
                        <Hash className="w-3 h-3 shrink-0" />
                        MST: {row.maSoThue}
                      </div>
                    )}
                  </div>
                  {(canEdit || canDelete) && (
                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {canEdit && (
                        <button
                          onClick={() => {
                            setEditingData(row);
                            setIsModalOpen(true);
                          }}
                          className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg cursor-pointer"
                          title="Sửa"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(row.id)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                          title="Xóa"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-1 text-xs text-slate-600">
                  {row.diaChi && (
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="break-words">
                        <strong className="text-slate-700">ĐKKD:</strong> {row.diaChi}
                      </span>
                    </div>
                  )}
                  {row.diaChiGiaoHangChinh && (
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span className="break-words">
                        <strong className="text-slate-700">Giao hàng:</strong>{" "}
                        {row.diaChiGiaoHangChinh}
                      </span>
                    </div>
                  )}
                  {row.soHopDongKinhTe && (
                    <div className="flex items-start gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="break-words">
                        <strong className="text-slate-700">HĐ:</strong> {row.soHopDongKinhTe}
                      </span>
                    </div>
                  )}
                  {(row.email || row.sdt) && (
                    <div className="flex items-start gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="break-all">
                        {row.email || row.sdt}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Fixed-Layout Table (>= md) — All columns visible, NO horizontal scrollbar */}
        <div className="hidden md:block w-full max-h-[calc(100vh-200px)] overflow-y-auto overflow-x-hidden">
          <table className="w-full table-fixed border-collapse text-left text-[12.5px] text-slate-700">
            <colgroup>
              <col className="w-[16%]" />
              <col className="w-[11%]" />
              <col className="w-[19%]" />
              <col className="w-[19%]" />
              <col className="w-[11%]" />
              <col className="w-[17%]" />
              <col className="w-[7%]" />
            </colgroup>
            <thead className="sticky top-0 z-10 bg-slate-100 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wide text-slate-700">
              <tr>
                <th className="px-2.5 py-2.5 border-r border-slate-200 leading-tight">
                  Tên viết tắt
                </th>
                <th className="px-2 py-2.5 border-r border-slate-200 leading-tight">
                  Mã số thuế
                </th>
                <th className="px-2.5 py-2.5 border-r border-slate-200 leading-tight">
                  Địa chỉ ĐKKD
                </th>
                <th className="px-2.5 py-2.5 border-r border-slate-200 leading-tight">
                  Địa chỉ giao hàng
                </th>
                <th className="px-2 py-2.5 border-r border-slate-200 leading-tight">
                  Số hợp đồng
                </th>
                <th className="px-2.5 py-2.5 border-r border-slate-200 leading-tight">
                  Liên hệ
                </th>
                <th className="px-1.5 py-2.5 text-center leading-tight">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 animate-pulse">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Không tìm thấy khách hàng nào.
                  </td>
                </tr>
              ) : (
                data.map((row, idx) => (
                  <tr
                    key={row.id}
                    onDoubleClick={() => {
                      if (canEdit) {
                        setEditingData(row);
                        setIsModalOpen(true);
                      }
                    }}
                    className={`transition-colors hover:bg-blue-50/60 ${
                      idx % 2 === 1 ? "bg-slate-50/40" : "bg-white"
                    } ${canEdit ? "cursor-pointer" : ""}`}
                  >
                    <td
                      className="px-2.5 py-2 border-r border-slate-100 align-middle"
                      title={row.tenKhachHang || ""}
                    >
                      <div className="font-semibold text-slate-900 leading-snug break-words line-clamp-2">
                        {row.tenKhachHang || "-"}
                      </div>
                    </td>
                    <td
                      className="px-2 py-2 border-r border-slate-100 align-middle font-mono text-[12px] text-slate-700 break-words"
                      title={row.maSoThue || ""}
                    >
                      {row.maSoThue || "-"}
                    </td>
                    <td
                      className="px-2.5 py-2 border-r border-slate-100 align-middle"
                      title={row.diaChi || ""}
                    >
                      <div className="leading-snug text-slate-600 break-words line-clamp-2">
                        {row.diaChi || "-"}
                      </div>
                    </td>
                    <td
                      className="px-2.5 py-2 border-r border-slate-100 align-middle"
                      title={row.diaChiGiaoHangChinh || ""}
                    >
                      <div className="leading-snug text-slate-600 break-words line-clamp-2">
                        {row.diaChiGiaoHangChinh || "-"}
                      </div>
                    </td>
                    <td
                      className="px-2 py-2 border-r border-slate-100 align-middle"
                      title={row.soHopDongKinhTe || ""}
                    >
                      <div className="leading-snug text-slate-700 break-words line-clamp-2">
                        {row.soHopDongKinhTe || "-"}
                      </div>
                    </td>
                    <td
                      className="px-2.5 py-2 border-r border-slate-100 align-middle"
                      title={row.email || row.sdt || ""}
                    >
                      <div className="leading-snug text-slate-600 break-words line-clamp-2">
                        {row.email || row.sdt || "-"}
                      </div>
                    </td>
                    <td className="px-1 py-2 align-middle text-center">
                      <div className="flex items-center justify-center gap-0.5">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingData(row);
                              setIsModalOpen(true);
                            }}
                            className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                            title="Sửa"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(row.id);
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-100 rounded-md transition-colors cursor-pointer"
                            title="Xóa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <KhachHangFormModal
        readOnly={false}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingData(null);
        }}
        initialData={editingData}
        onSuccess={() => {
          loadData();
          setIsModalOpen(false);
          setEditingData(null);
        }}
      />
    </div>
  );
}
