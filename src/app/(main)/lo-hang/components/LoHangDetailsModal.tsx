"use client";

import { X, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { format } from "date-fns";
import clsx from "clsx";

const TRANG_THAI_COLORS: any = {
  "chua_gan_xe": "text-orange-600 bg-orange-100 border-orange-200",
  "da_gan_xe": "text-blue-600 bg-blue-100 border-blue-200",
  "dang_van_chuyen": "text-purple-600 bg-purple-100 border-purple-200",
  "cat_mooc_ha_cont": "text-indigo-600 bg-indigo-100 border-indigo-200",
  "hoan_tat": "text-green-600 bg-green-100 border-green-200",
  "huy": "text-gray-600 bg-gray-100 border-gray-200",
};

const TRANG_THAI_LABELS: any = {
  "chua_gan_xe": "Chưa gán xe",
  "da_gan_xe": "Đã gán xe",
  "dang_van_chuyen": "Đang vận chuyển",
  "cat_mooc_ha_cont": "Cắt mooc hạ cont",
  "hoan_tat": "Hoàn tất",
  "huy": "Hủy",
};

export default function LoHangDetailsModal({ 
  isOpen, 
  onClose, 
  id 
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  id: number;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isOpen || !id) return;
    
    const fetchDetails = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/lo-hang/${id}`);
        const json = await res.json();
        setData(json.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [id, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl relative flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="px-6 py-4 border-b flex justify-between items-center sticky top-0 bg-white rounded-t-xl z-10">
          <h2 className="text-xl font-bold text-gray-800">
            Chi tiết Lô hàng: {data?.maLo || "Đang tải..."}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full text-gray-500 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-green-600 mb-4" />
              <p className="text-gray-500">Đang tải thông tin chi tiết...</p>
            </div>
          ) : !data ? (
            <div className="text-center py-12 text-red-500">
              Không tìm thấy lô hàng này.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Cột thông tin */}
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold text-gray-800 border-b pb-2 mb-3">Thông tin Chung</h3>
                  <div className="grid grid-cols-2 gap-y-3 text-sm">
                    <div className="text-gray-500">Khách hàng</div>
                    <div className="font-medium text-right">{data.maKhachHang} - {data.tenKhachHang}</div>
                    
                    <div className="text-gray-500">Hàng hóa</div>
                    <div className="font-medium text-right">{data.tenHangHoa}</div>
                    
                    <div className="text-gray-500">Loại hàng / Cont</div>
                    <div className="font-medium text-right">{data.loaiHang} - {data.loaiCont}</div>
                    
                    <div className="text-gray-500">Bãi nâng</div>
                    <div className="font-medium text-right">{data.baiNang}</div>
                    
                    <div className="text-gray-500">Điểm đóng trả</div>
                    <div className="font-medium text-right">{data.diemDongTraHang || "-"}</div>
                    
                    <div className="text-gray-500">Ghi chú</div>
                    <div className="font-medium text-right">{data.ghiChu || "-"}</div>
                  </div>
                </div>

                {data.trangThai === "cat_mooc_ha_cont" && (
                  <div>
                    <h3 className="font-semibold text-gray-800 border-b pb-2 mb-3">Thông tin Hạ Cont</h3>
                    <div className="grid grid-cols-2 gap-y-3 text-sm">
                      <div className="text-gray-500">Thời gian hạ</div>
                      <div className="font-medium text-right">
                        {data.thoiGianHaCont ? format(new Date(data.thoiGianHaCont), "dd/MM/yyyy HH:mm") : "-"}
                      </div>
                      
                      <div className="text-gray-500">Địa điểm hạ</div>
                      <div className="font-medium text-right">{data.diaDiemHaCont || "-"}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Cột Timeline */}
              <div>
                <h3 className="font-semibold text-gray-800 border-b pb-2 mb-4">Lịch sử Trạng thái</h3>
                <div className="relative border-l-2 border-gray-100 ml-3 space-y-6">
                  {data.lichSuTrangThai?.length === 0 ? (
                    <div className="pl-6 text-sm text-gray-500 italic">Chưa có thay đổi trạng thái nào.</div>
                  ) : (
                    data.lichSuTrangThai.map((history: any, index: number) => (
                      <div key={history.id} className="relative pl-6">
                        <div className={clsx(
                          "absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 bg-white",
                          TRANG_THAI_COLORS[history.trangThaiMoi]?.split(" ")[0].replace("text", "border") || "border-gray-300"
                        )}></div>
                        
                        <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 shadow-sm">
                          <div className="flex justify-between items-start mb-1">
                            <span className={clsx("px-2 py-0.5 rounded text-xs font-semibold", TRANG_THAI_COLORS[history.trangThaiMoi])}>
                              {TRANG_THAI_LABELS[history.trangThaiMoi] || history.trangThaiMoi}
                            </span>
                            <span className="text-xs text-gray-400">
                              {format(new Date(history.createdAt), "dd/MM/yyyy HH:mm")}
                            </span>
                          </div>
                          <div className="text-sm mt-2 text-gray-700">
                            Người thực hiện: <span className="font-medium">{history.nguoiThucHien || "Hệ thống"}</span>
                          </div>
                          {history.ghiChu && (
                            <div className="text-sm mt-1 text-gray-600 italic">
                              "{history.ghiChu}"
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          )}
        </div>
      </div>
    </div>
  );
}

