"use client";

import { useState, useEffect } from "react";
import TipTapEditor from "./TipTapEditor";
import { Save, Eye, ArrowLeft, Loader2, History } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";

// Example placeholders for "Lệnh vận chuyển"
const PLACEHOLDERS: any = {
  lenh_van_chuyen: [
    { id: "maLo", label: "Mã lô hàng" },
    { id: "tenKhachHang", label: "Tên khách hàng" },
    { id: "tenHangHoa", label: "Tên hàng hóa" },
    { id: "loaiCont", label: "Loại Cont" },
    { id: "loaiHang", label: "Loại Hàng" },
    { id: "baiNang", label: "Bãi nâng" },
    { id: "ngayKeoVe", label: "Ngày kéo về" },
  ]
};

export default function TemplateEditor({ 
  initialData 
}: { 
  initialData?: any 
}) {
  const router = useRouter();
  
  const [tenMau, setTenMau] = useState(initialData?.tenMau || "");
  const [loaiMau, setLoaiMau] = useState(initialData?.loaiMau || "lenh_van_chuyen");
  const [content, setContent] = useState(initialData?.noiDungTemplate || "<p>Soạn thảo nội dung tại đây...</p>");
  const [editorInstance, setEditorInstance] = useState<any>(null);
  
  const [isSaving, setIsSaving] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const handleSave = async () => {
    if (!tenMau) {
      alert("Vui lòng nhập tên mẫu");
      return;
    }
    
    setIsSaving(true);
    try {
      const url = initialData ? `/api/mau-don-phieu/${initialData.id}` : `/api/mau-don-phieu`;
      const method = initialData ? "PATCH" : "POST";
      
      // Save content and valid placeholders list
      const danhSachBien = JSON.stringify(PLACEHOLDERS[loaiMau] || []);
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenMau,
          loaiMau,
          noiDungTemplate: content,
          danhSachBienDongDuoc: danhSachBien
        })
      });

      if (res.ok) {
        const json = await res.json();
        setToast(`Đã lưu phiên bản v${json.data.currentVersion}`);
        setTimeout(() => setToast(null), 3000);
        
        if (!initialData) {
          router.push(`/templates/${json.data.id}`);
        }
      } else {
        alert("Có lỗi khi lưu");
      }
    } catch (e) {
      alert("Lỗi mạng");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePreview = async () => {
    setIsPreviewing(true);
    try {
      const mockData = {
        maLo: "MOCK/001",
        tenKhachHang: "Công ty TNHH Demo",
        tenHangHoa: "Hàng gia dụng",
        loaiCont: "40HC",
        loaiHang: "Nhap",
        baiNang: "Bãi Cảng Cát Lái",
        ngayKeoVe: "09/09/2026 14:00"
      };

      const res = await fetch("/api/render-document", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isPreview: true,
          htmlTemplate: content,
          previewData: mockData
        })
      });

      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        window.open(url, '_blank');
      } else {
        alert("Lỗi render PDF");
      }
    } catch (e) {
      alert("Lỗi kết nối render PDF");
    } finally {
      setIsPreviewing(false);
    }
  };

  const insertVariable = (id: string, label: string) => {
    if (editorInstance) {
      editorInstance.commands.insertPlaceholder(id, label);
      editorInstance.commands.focus();
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50 pb-12">
      {/* Header */}
      <PageHeader
        title={
          <div className="flex flex-col gap-1">
            <input 
              value={tenMau}
              onChange={e => setTenMau(e.target.value)}
              placeholder="Nhập tên mẫu in..."
              className="text-xl font-bold bg-transparent border-none focus:outline-none focus:ring-0 p-0 m-0 w-[400px]"
            />
            {initialData && <span className="text-xs text-gray-500 font-normal">Phiên bản hiện tại: v{initialData.currentVersion}</span>}
          </div>
        }
        breadcrumbs={[
          { label: "Mẫu đơn", href: "/templates" },
          { label: initialData ? "Sửa mẫu" : "Tạo mới" }
        ]}
      >
        <div className="flex items-center gap-3">
          <select 
            value={loaiMau} 
            onChange={e => setLoaiMau(e.target.value)}
            disabled={!!initialData}
            className="px-3 py-2 border rounded-lg bg-gray-50 text-sm focus:outline-none"
          >
            <option value="lenh_van_chuyen">Lệnh vận chuyển</option>
            <option value="bien_ban_giao_nhan">Biên bản giao nhận</option>
          </select>

          {initialData && (
            <button 
              onClick={() => setShowHistory(true)}
              className="px-4 py-2 border rounded-lg flex items-center font-medium shadow-sm hover:bg-gray-50 transition"
            >
              <History className="w-4 h-4 mr-2" />
              Lịch sử version
            </button>
          )}

          <button 
            onClick={handlePreview}
            disabled={isPreviewing}
            className="px-4 py-2 border border-blue-200 text-blue-700 bg-blue-50 rounded-lg flex items-center font-medium shadow-sm hover:bg-blue-100 transition"
          >
            {isPreviewing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Eye className="w-4 h-4 mr-2" />}
            Xem trước
          </button>
          
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg flex items-center font-medium shadow-sm transition disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
            Lưu mẫu
          </button>
        </div>
      </PageHeader>

      {/* Main Workspace */}
      <div className="flex-1 overflow-hidden flex mx-6 mb-6 rounded-xl border border-gray-200 shadow-sm">
        {/* Left: Editor */}
        <div className="w-[70%] p-6 h-full border-r bg-gray-50">
          <TipTapEditor 
            content={content} 
            onChange={setContent} 
            onEditorReady={setEditorInstance} 
          />
        </div>

        {/* Right: Variables Sidebar */}
        <div className="w-[30%] bg-white p-6 overflow-y-auto">
          <h3 className="font-bold text-gray-800 mb-4 text-lg">Chèn trường dữ liệu</h3>
          <p className="text-sm text-gray-500 mb-6">
            Click vào các biến bên dưới để chèn vào vị trí con trỏ trong văn bản. Khi in đơn, hệ thống sẽ tự động điền dữ liệu thật.
          </p>

          <div className="flex flex-col gap-2">
            {PLACEHOLDERS[loaiMau]?.map((variable: any) => (
              <button
                key={variable.id}
                onClick={() => insertVariable(variable.id, variable.label)}
                className="text-left px-4 py-3 bg-gray-50 hover:bg-blue-50 hover:text-blue-700 border border-gray-100 hover:border-blue-200 rounded-lg transition-colors group flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-sm">{variable.label}</div>
                  <div className="text-xs text-gray-400 font-mono mt-1 group-hover:text-blue-400">
                    {`{{${variable.id}}}`}
                  </div>
                </div>
                <div className="text-xl text-gray-300 group-hover:text-blue-300">+</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 bg-gray-900 text-white px-6 py-3 rounded-lg shadow-xl animate-fade-in-up z-50 flex items-center">
          <div className="w-2 h-2 bg-green-400 rounded-full mr-3"></div>
          {toast}
        </div>
      )}

      {/* History Modal - Basic display */}
      {showHistory && initialData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl">
            <div className="px-6 py-4 border-b flex justify-between items-center">
              <h2 className="text-xl font-bold">Lịch sử phiên bản</h2>
              <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-gray-100 rounded-full"><ArrowLeft className="w-5 h-5"/></button>
            </div>
            <div className="p-6 max-h-[60vh] overflow-y-auto space-y-4">
              {initialData.versions?.map((v:any) => (
                <div key={v.id} className="p-4 border rounded-lg bg-gray-50 flex justify-between items-center">
                  <div>
                    <div className="font-bold text-gray-800">Phiên bản v{v.version}</div>
                    <div className="text-xs text-gray-500">{new Date(v.createdAt).toLocaleString('vi-VN')}</div>
                  </div>
                  <button className="text-sm text-blue-600 hover:underline">Xem nội dung (Read-only)</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

