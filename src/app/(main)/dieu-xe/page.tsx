"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Search, Filter, ChevronDown, ChevronRight, Truck, Download, LayoutTemplate, Columns } from "lucide-react";
import LoHangTable from "../lo-hang/components/LoHangTable";
import DieuXeFormModal from "./components/DieuXeFormModal";
import DuplicateAlertPopup, { DuplicateAlertSummary } from "@/components/ui/DuplicateAlertPopup";
import clsx from "clsx";
import { usePermissions } from "@/hooks/usePermissions";

function getLocalYMD(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function DieuXePage() {
  const { can, isLoading: permLoading } = usePermissions();
  const canDispatch = !permLoading && (can("dieu_xe", "them") || can("dieu_xe", "sua"));
  const canExport = !permLoading && can("dieu_xe", "xuatDuLieu");

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateLimitWindow, setDateLimitWindow] = useState<{ min: string; max: string } | null>(null);
  const [duplicateAlert, setDuplicateAlert] = useState<DuplicateAlertSummary | null>(null);
  const [showDuplicatePopup, setShowDuplicatePopup] = useState(false);

  // Filters (Admin xem toàn bộ; tài khoản khác bị giới hạn 4 ngày: hôm qua -> ngày kia từ API)
  const [search, setSearch] = useState("");
  const [ganXeFilter, setGanXeFilter] = useState("tat_ca");
  const [ngayKeoVeTu, setNgayKeoVeTu] = useState(() => getLocalYMD(0));
  const [ngayKeoVeDen, setNgayKeoVeDen] = useState(() => getLocalYMD(1));
  const [maKhachHang, setMaKhachHang] = useState("");
  const [nhaXe, setNhaXe] = useState("");
  const [bks, setBks] = useState("");
  const [laiXe, setLaiXe] = useState("");
  const [loaiHangFilter, setLoaiHangFilter] = useState("");
  const [khachHangs, setKhachHangs] = useState<any[]>([]);

  // Filter expand/collapse
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tms_dieu_xe_filter_expanded");
      if (saved === "true") setIsFilterExpanded(true);
    } catch (e) {}
  }, []);

  const toggleFilterExpanded = () => {
    setIsFilterExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tms_dieu_xe_filter_expanded", String(next));
      } catch (e) {}
      return next;
    });
  };

  const isFilterActive = useMemo(() => {
    const defaultFrom = getLocalYMD(0);
    const defaultTo = getLocalYMD(1);
    return Boolean(
      (search && search.trim() !== "") ||
        (maKhachHang && maKhachHang !== "") ||
        (nhaXe && nhaXe.trim() !== "") ||
        (bks && bks.trim() !== "") ||
        (laiXe && laiXe.trim() !== "") ||
        (loaiHangFilter && loaiHangFilter !== "") ||
        ganXeFilter !== "tat_ca" ||
        (ngayKeoVeTu && ngayKeoVeTu !== defaultFrom) ||
        (ngayKeoVeDen && ngayKeoVeDen !== defaultTo)
    );
  }, [search, maKhachHang, nhaXe, bks, laiXe, loaiHangFilter, ganXeFilter, ngayKeoVeTu, ngayKeoVeDen]);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const limit = 150;

  // Modal & selection
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingData, setEditingData] = useState<any>(null);
  const [selectedRowId, setSelectedRowId] = useState<number | null>(null);

  // Layout compact toggle
  const [isCompact, setIsCompact] = useState(true);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    try {
      const saved = localStorage.getItem("tms_lo_hang_compact");
      if (saved !== null) setIsCompact(saved === "true");
    } catch (e) {}
  }, []);

  const toggleCompact = () => {
    setIsCompact((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tms_lo_hang_compact", String(next));
      } catch (e) {}
      return next;
    });
  };

  const selectedRow = useMemo(() => {
    if (!selectedRowId) return null;
    return data.find((item) => item.id === selectedRowId) || null;
  }, [selectedRowId, data]);

  const handleRowClick = (row: any) => {
    if (selectedRowId === row.id) {
      setSelectedRowId(null);
    } else {
      setSelectedRowId(row.id);
    }
  };

  const handleOpenGanXe = (row: any) => {
    setEditingData(row);
    setIsModalOpen(true);
  };

  useEffect(() => {
    fetch("/api/khach-hang")
      .then((res) => res.json())
      .then((res) => {
        if (res.data) setKhachHangs(res.data);
      })
      .catch(() => {});
  }, []);

  const loadData = async () => {
    setLoading(true);
    setSelectedRowId(null);
    try {
      const query = new URLSearchParams({
        search,
        page: page.toString(),
      });
      if (ganXeFilter && ganXeFilter !== "tat_ca") {
        query.append("ganXeFilter", ganXeFilter);
      }
      if (ngayKeoVeTu && ngayKeoVeDen) {
        query.append("ngayKeoVe", `${ngayKeoVeTu}_${ngayKeoVeDen}`);
      } else if (ngayKeoVeTu) {
        query.append("ngayKeoVe", `${ngayKeoVeTu}_`);
      } else if (ngayKeoVeDen) {
        query.append("ngayKeoVe", `_${ngayKeoVeDen}`);
      }
      if (maKhachHang) query.append("maKhachHang", maKhachHang);
      if (nhaXe.trim()) query.append("nhaXe", nhaXe.trim());
      if (bks.trim()) query.append("bks", bks.trim());
      if (laiXe.trim()) query.append("laiXe", laiXe.trim());
      if (loaiHangFilter) query.append("loaiHang", loaiHangFilter);

      const res = await fetch(`/api/lo-hang?${query.toString()}`);
      const json = await res.json();
      setData(json.data || []);
      setTotalCount(json.totalCount || 0);
      if (json.duplicateAlert && json.duplicateAlert.totalViolatingOrders > 0) {
        setDuplicateAlert(json.duplicateAlert);
        setShowDuplicatePopup(true);
      } else {
        setDuplicateAlert(null);
        setShowDuplicatePopup(false);
      }
      if (json.isDateLimited && json.dateLimitWindow) {
        setDateLimitWindow(json.dateLimitWindow);
        setNgayKeoVeTu((prev) =>
          !prev || prev < json.dateLimitWindow.min || prev > json.dateLimitWindow.max
            ? json.dateLimitWindow.min
            : prev
        );
        setNgayKeoVeDen((prev) =>
          !prev || prev < json.dateLimitWindow.min || prev > json.dateLimitWindow.max
            ? json.dateLimitWindow.max
            : prev
        );
      } else {
        setDateLimitWindow(null);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, ganXeFilter, ngayKeoVeTu, ngayKeoVeDen, maKhachHang, nhaXe, bks, laiXe, loaiHangFilter, page]);

  const handleExportExcel = () => {
    if (!data || data.length === 0) {
      alert("Không có dữ liệu để xuất");
      return;
    }
    const headers = ["STT", "Ngày kế hoạch", "Giờ", "Khách hàng", "Hàng hóa", "Mã lô", "Loại xe", "Trạng thái"];
    const rows = data.map((item, index) => [
      index + 1,
      item.ngayKeoVe ? new Date(item.ngayKeoVe).toLocaleDateString("vi-VN") : "",
      item.gioHenLay || "",
      item.tenKhachHang || "",
      item.tenHangHoa || "",
      item.maLo || "",
      item.loaiCont || "",
      item.trangThai || "",
    ]);
    const csvContent =
      "data:text/csv;charset=utf-8,\uFEFF" +
      [
        headers.join(","),
        ...rows.map((e) => e.map((cell) => '"' + (cell || "").toString().replace(/"/g, '""') + '"').join(",")),
      ].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Danh_sach_dieu_xe_" + new Date().getTime() + ".csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const stats = useMemo(() => {
    let cont20 = 0,
      cont40 = 0,
      cont45 = 0,
      daGan = 0,
      chuaGan = 0,
      vthlDaGan = 0,
      ngoaiDaGan = 0;
    data.forEach((item) => {
      const lc = (item.loaiCont || "").trim().toUpperCase();
      if (lc.startsWith("20")) cont20++;
      else if (lc.startsWith("40")) cont40++;
      else if (lc.startsWith("45")) cont45++;

      if (item.trangThai === "chua_gan_xe") {
        chuaGan++;
      } else {
        daGan++;
        if (item.loaiNhaXeChuyen === "thue_ngoai") ngoaiDaGan++;
        else vthlDaGan++;
      }
    });
    return { t: data.length, cont20, cont40, cont45, daGan, chuaGan, vthlDaGan, ngoaiDaGan };
  }, [data]);

  const totalPages = Math.ceil(totalCount / limit);
  const isSelectedAssigned = selectedRow ? selectedRow.trangThai !== "chua_gan_xe" : false;

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 overflow-hidden bg-slate-50">
      {/* 1. Header gọn gàng (tiêu đề + breadcrumb 1 hàng) */}
      <div className="bg-white border-b px-3 py-1 flex items-center justify-between shadow-sm flex-shrink-0 z-20">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-bold text-gray-800 tracking-tight uppercase leading-none">Điều xe</h1>
          <nav className="flex items-center text-[11px] text-gray-400 uppercase">
            <Link href="/" className="hover:text-blue-600 hover:underline">Trang chủ</Link>
            <ChevronRight className="w-3 h-3 mx-1 text-gray-300" />
            <Link href="/lo-hang" className="hover:text-blue-600 hover:underline">Điều hành</Link>
            <ChevronRight className="w-3 h-3 mx-1 text-gray-300" />
            <span className="text-gray-600 font-medium">Điều xe</span>
          </nav>
        </div>
      </div>

      {/* 2. Top Controls: Bộ lọc + Toolbar */}
      <div className="px-2.5 pt-1 pb-0.5 flex-shrink-0 space-y-1">
        {/* Bộ lọc (Expandable, thu gọn mặc định) */}
        <div className="bg-white rounded border border-gray-200 shadow-sm overflow-hidden transition-all duration-200">
          <button
            type="button"
            onClick={toggleFilterExpanded}
            className="w-full flex items-center justify-between px-2.5 py-1 bg-white hover:bg-slate-50 transition-colors text-xs font-semibold text-slate-700 cursor-pointer select-none"
          >
            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-blue-600" />
              <span>Bộ lọc</span>
              {isFilterActive && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse"></span>
                  Đang lọc
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 font-normal">
              <span>{isFilterExpanded ? "Thu gọn" : "Mở rộng"}</span>
              <ChevronDown
                className={clsx(
                  "w-3.5 h-3.5 text-slate-500 transition-transform duration-200",
                  isFilterExpanded && "rotate-180"
                )}
              />
            </div>
          </button>

          {isFilterExpanded && (
            <div className="p-2.5 border-t border-gray-100 animate-in fade-in duration-150">
              <div className="grid grid-cols-2 sm:grid-cols-5 md:grid-cols-9 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Tìm kiếm</label>
                  <div className="relative">
                    <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Mã lô, mô tả..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                      className="pl-7 pr-2 py-1 w-full border rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Trạng thái gán xe</label>
                  <select
                    value={ganXeFilter}
                    onChange={(e) => {
                      setGanXeFilter(e.target.value);
                      setPage(1);
                    }}
                    className="px-2 py-1 w-full border rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="chua_gan_xe">Chưa gán xe</option>
                    <option value="da_gan_xe">Đã gán xe</option>
                    <option value="tat_ca">Tất cả</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Từ ngày</label>
                  <input
                    type="date"
                    min={dateLimitWindow?.min}
                    max={dateLimitWindow?.max}
                    value={ngayKeoVeTu}
                    onChange={(e) => {
                      setNgayKeoVeTu(e.target.value);
                      setPage(1);
                    }}
                    className="px-2 py-1 w-full border rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Đến ngày</label>
                  <input
                    type="date"
                    min={dateLimitWindow?.min}
                    max={dateLimitWindow?.max}
                    value={ngayKeoVeDen}
                    onChange={(e) => {
                      setNgayKeoVeDen(e.target.value);
                      setPage(1);
                    }}
                    className="px-2 py-1 w-full border rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Khách hàng</label>
                  <select
                    value={maKhachHang}
                    onChange={(e) => {
                      setMaKhachHang(e.target.value);
                      setPage(1);
                    }}
                    className="px-2 py-1 w-full border rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">-- Tất cả --</option>
                    {khachHangs.map((k) => (
                      <option key={k.maKhachHang} value={k.maKhachHang}>
                        {k.tenKhachHang}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Nhà xe</label>
                  <input
                    type="text"
                    placeholder="VTHL, tên nhà xe..."
                    value={nhaXe}
                    onChange={(e) => {
                      setNhaXe(e.target.value);
                      setPage(1);
                    }}
                    className="px-2 py-1 w-full border rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">BKS</label>
                  <input
                    type="text"
                    placeholder="Biển kiểm soát..."
                    value={bks}
                    onChange={(e) => {
                      setBks(e.target.value);
                      setPage(1);
                    }}
                    className="px-2 py-1 w-full border rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Tên lái xe</label>
                  <input
                    type="text"
                    placeholder="Tên lái xe..."
                    value={laiXe}
                    onChange={(e) => {
                      setLaiXe(e.target.value);
                      setPage(1);
                    }}
                    className="px-2 py-1 w-full border rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-gray-500 mb-0.5">Phân loại</label>
                  <select
                    value={loaiHangFilter}
                    onChange={(e) => {
                      setLoaiHangFilter(e.target.value);
                      setPage(1);
                    }}
                    className="px-2 py-1 w-full border rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                  >
                    <option value="">-- Tất cả --</option>
                    <option value="NhapFCL">Nhập FCL</option>
                    <option value="NhapLCL">Nhập LCL</option>
                    <option value="XuatFCL">Xuất FCL</option>
                    <option value="XuatLCL">Xuất LCL</option>
                    <option value="NoiDia">Nội địa</option>
                    <option value="ChuyenKho">Chuyển kho</option>
                    <option value="ChiDinh">Chỉ định</option>
                    <option value="NhapAIR">Nhập AIR</option>
                    <option value="XuatAIR">Xuất AIR</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Toolbar (1 hàng giống Lô hàng) */}
        <div className="bg-white rounded border border-gray-200 px-2 py-0.5 flex items-center justify-between gap-1.5 shadow-sm flex-nowrap overflow-x-auto hide-x-scrollbar">
          <div className="flex items-center gap-1.5 flex-nowrap">
            {canDispatch && (
              <button
                disabled={!selectedRow}
                onClick={() => selectedRow && handleOpenGanXe(selectedRow)}
                className={clsx(
                  "flex items-center px-2.5 py-1 border rounded text-xs font-medium transition-colors whitespace-nowrap",
                  selectedRow
                    ? "bg-white hover:bg-gray-50 border-gray-200 text-gray-700"
                    : "bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed"
                )}
              >
                <Truck className={clsx("w-3.5 h-3.5 mr-1", selectedRow ? (isSelectedAssigned ? "text-amber-600" : "text-blue-600") : "text-gray-300")} />
                {isSelectedAssigned ? "Sửa gán xe" : "Gán xe"}
              </button>
            )}

            {canDispatch && <div className="w-px h-4 bg-gray-300 mx-0.5"></div>}

            <select
              value={ganXeFilter}
              onChange={(e) => {
                setGanXeFilter(e.target.value);
                setPage(1);
              }}
              className="px-2 py-1 border border-gray-200 rounded text-xs font-medium text-gray-700 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="chua_gan_xe">Chưa gán xe</option>
              <option value="da_gan_xe">Đã gán xe</option>
              <option value="tat_ca">Tất cả</option>
            </select>

            {canExport && <div className="w-px h-4 bg-gray-300 mx-0.5"></div>}

            {canExport && (
              <button
                onClick={handleExportExcel}
                className="flex items-center px-2.5 py-1 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 rounded text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 mr-1 text-teal-600" />
                Xuất Excel
              </button>
            )}
          </div>

          {/* Compact Toggle */}
          <div className="flex items-center flex-shrink-0">
            <button
              onClick={toggleCompact}
              className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-gray-600 hover:text-gray-900 border rounded hover:bg-gray-50 transition-colors bg-white whitespace-nowrap"
              title="Chuyển đổi chế độ xem Gọn/Thoáng"
            >
              {!isMounted ? <Columns className="w-3.5 h-3.5" /> : isCompact ? <LayoutTemplate className="w-3.5 h-3.5" /> : <Columns className="w-3.5 h-3.5" />}
              <span>{!isMounted ? "Gọn" : isCompact ? "Thoáng" : "Gọn"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. VÙNG BẢNG CHIẾM HẾT CHIỀU CAO CÒN LẠI */}
      <div className="flex-1 min-h-0 px-2 py-0.5 flex flex-col overflow-hidden">
        {loading ? (
          <div className="flex-1 bg-white rounded border border-gray-200 p-8 flex items-center justify-center text-gray-500 font-medium text-sm">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-2"></div>
            Đang tải dữ liệu...
          </div>
        ) : data.length === 0 ? (
          <div className="flex-1 bg-white rounded border border-gray-200 p-8 flex items-center justify-center text-gray-500 font-medium text-sm">
            Không tìm thấy lô hàng nào phù hợp
          </div>
        ) : (
          <LoHangTable
            data={data}
            loading={loading}
            mode="dieu-xe"
            onRefresh={loadData}
            onRowClick={handleRowClick}
            onRowDoubleClick={canDispatch ? handleOpenGanXe : undefined}
            selectedRowId={selectedRowId || undefined}
            isCompact={isCompact}
            canEditPhone={canDispatch}
          />
        )}
      </div>

      {/* 4. THANH PHÂN TRANG DÍNH ĐÁY */}
      <div className="flex-shrink-0 bg-white border-t border-gray-200 px-3 py-1 flex justify-between items-center z-20 text-xs shadow-sm">
        <div className="text-gray-600">
          Hiển thị trang <span className="font-semibold text-gray-800">{page}</span> / <span className="font-semibold text-gray-800">{totalPages || 1}</span> (tổng <span className="font-semibold text-blue-600">{totalCount}</span> bản ghi)
        </div>
        <div className="flex items-center space-x-1.5">
          <button
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-2.5 py-1 border border-gray-200 rounded disabled:opacity-40 hover:bg-gray-50 text-xs font-medium transition-colors"
          >
            Trước
          </button>
          <span className="px-2 py-0.5 text-xs text-gray-500">
            {page} / {totalPages || 1}
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-2.5 py-1 border border-gray-200 rounded disabled:opacity-40 hover:bg-gray-50 text-xs font-medium transition-colors"
          >
            Tiếp
          </button>
        </div>
      </div>

      {/* 5. STATUS BAR DÍNH ĐÁY */}
      <div className="flex-shrink-0 bg-slate-800 text-white border-t border-slate-700 z-30">
        <div className="flex flex-wrap items-center justify-between px-4 py-1 text-xs font-medium">
          <div className="flex items-center divide-x divide-slate-600 overflow-x-auto hide-x-scrollbar py-0.5">
            <div className="pr-3 text-slate-300 whitespace-nowrap">Tổng số lô: <span className="text-white font-bold ml-1">{stats.t}</span></div>
            <div className="px-3 text-amber-300 whitespace-nowrap">CON&apos;T 20: <span className="text-white font-bold ml-1">{stats.cont20}</span></div>
            <div className="px-3 text-purple-300 whitespace-nowrap">CON&apos;T 40: <span className="text-white font-bold ml-1">{stats.cont40}</span></div>
            <div className="px-3 text-rose-300 whitespace-nowrap">CON&apos;T 45: <span className="text-white font-bold ml-1">{stats.cont45}</span></div>
            <div className="px-3 text-emerald-300 whitespace-nowrap">Tổng xe đã gán: <span className="text-white font-bold ml-1">{stats.daGan}</span></div>
            <div className="px-3 text-orange-300 whitespace-nowrap">Tổng xe chưa gán: <span className="text-white font-bold ml-1">{stats.chuaGan}</span></div>
            <div className="px-3 text-sky-300 whitespace-nowrap">Xe VTHL đã gán: <span className="text-white font-bold ml-1">{stats.vthlDaGan}</span></div>
            <div className="pl-3 text-teal-300 whitespace-nowrap">Xe ngoài đã gán: <span className="text-white font-bold ml-1">{stats.ngoaiDaGan}</span></div>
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

      <DuplicateAlertPopup
        alert={duplicateAlert}
        visible={showDuplicatePopup}
        onClose={() => setShowDuplicatePopup(false)}
      />
    </div>
  );
}
