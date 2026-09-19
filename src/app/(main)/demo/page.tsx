"use client";

import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import DataTable from "@/components/ui/DataTable";
import StatusBadge from "@/components/ui/StatusBadge";
import FormModal from "@/components/ui/FormModal";
import { Package, Truck, FileText, CheckCircle2 } from "lucide-react";
import { createColumnHelper } from "@tanstack/react-table";
import { useState } from "react";

// Mock Data cho DataTable
type MockData = {
  id: string;
  name: string;
  status: "success" | "warning" | "danger" | "info" | "default";
  date: string;
};

const mockData: MockData[] = [
  { id: "L001", name: "Đơn hàng Fushan", status: "success", date: "09/09/2026" },
  { id: "L002", name: "Đơn hàng Samsung", status: "warning", date: "10/09/2026" },
  { id: "L003", name: "Đơn hàng LG", status: "info", date: "11/09/2026" },
  { id: "L004", name: "Đơn hàng Apple", status: "danger", date: "12/09/2026" },
];

const columnHelper = createColumnHelper<MockData>();

const columns = [
  columnHelper.accessor("id", { header: "Mã" }),
  columnHelper.accessor("name", { header: "Tên lô hàng" }),
  columnHelper.accessor("status", {
    header: "Trạng thái",
    cell: (info) => {
      const val = info.getValue();
      const labels = {
        success: "Hoàn thành",
        warning: "Đang chờ",
        danger: "Lỗi",
        info: "Đang xử lý",
        default: "Chưa phân công"
      };
      return <StatusBadge status={val} label={labels[val]} />;
    }
  }),
  columnHelper.accessor("date", { header: "Ngày tạo" }),
  columnHelper.display({
    id: "actions",
    header: "Thao tác",
    cell: () => <button className="text-primary-600 hover:underline">Sửa</button>
  })
];

export default function DemoPage() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="pb-12">
      <PageHeader 
        title="Trang Demo Design System" 
        breadcrumbs={[{ label: "Trang chủ", href: "/" }, { label: "Demo UI" }]}
      >
        <button className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-lg hover:bg-gray-50 shadow-sm transition">
          Hủy bỏ
        </button>
        <button 
          onClick={() => setModalOpen(true)}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 shadow-sm transition"
        >
          Lưu thay đổi
        </button>
      </PageHeader>

      <div className="p-6 space-y-8">
        {/* StatCards */}
        <section>
          <h2 className="text-lg font-bold mb-4">1. Thống kê (StatCard)</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard title="Tổng Lô hàng" value={1250} icon={Package} trend={{ value: 12.5, isUp: true }} />
            <StatCard title="Đang vận chuyển" value={45} icon={Truck} trend={{ value: 5.2, isUp: false }} />
            <StatCard title="Mẫu in đã tạo" value={12} icon={FileText} />
            <StatCard title="Đã đối soát" value={980} icon={CheckCircle2} />
          </div>
        </section>

        {/* Input Fixes */}
        <section className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
          <h2 className="text-lg font-bold mb-4">2. Test Input Contrast (Sửa lỗi chữ mờ)</h2>
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label>Input Text thường</label>
              <input type="text" placeholder="Ví dụ: Nhập mã KH..." className="w-full px-3 py-2" />
            </div>
            <div>
              <label>Select Option</label>
              <select className="w-full px-3 py-2">
                <option value="">-- Chọn trạng thái --</option>
                <option value="1">Đang xử lý</option>
              </select>
            </div>
            <div className="col-span-2">
              <label>Textarea</label>
              <textarea placeholder="Nhập ghi chú chi tiết..." className="w-full px-3 py-2 h-24"></textarea>
            </div>
          </div>
        </section>

        {/* DataTable */}
        <section>
          <h2 className="text-lg font-bold mb-4">3. Bảng Dữ liệu (DataTable)</h2>
          <DataTable columns={columns as any} data={mockData} />
        </section>
      </div>

      {/* Modal */}
      <FormModal 
        isOpen={modalOpen} 
        onClose={() => setModalOpen(false)} 
        title="Thêm mới Lô hàng"
        width="lg"
      >
        <div className="p-6 border-b border-gray-100">
          <p className="text-slate-500 mb-4">Đây là modal chuẩn theo Design System.</p>
          <div>
            <label>Tên Lô Hàng</label>
            <input type="text" placeholder="Nhập tên..." className="w-full px-3 py-2 mb-4" />
          </div>
        </div>
        <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 rounded-b-xl">
          <button onClick={() => setModalOpen(false)} className="px-4 py-2 border rounded-md bg-white hover:bg-gray-50">Hủy</button>
          <button className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700">Xác nhận</button>
        </div>
      </FormModal>
    </div>
  );
}

