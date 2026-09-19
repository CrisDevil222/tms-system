"use client";

import { useEffect, useState } from "react";
import FormModal from "@/components/ui/FormModal";
import { format } from "date-fns";
import { Loader2 } from "lucide-react";

export default function HistoryModal({ 
  isOpen, onClose, initialData 
}: { 
  isOpen: boolean; onClose: () => void; initialData: any;
}) {
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && initialData) {
      setLoading(true);
      fetch(`/api/lo-hang/${initialData.id}`)
        .then(res => res.json())
        .then(data => {
          if (data.data?.lichSuTrangThai) {
            setHistory(data.data.lichSuTrangThai);
          }
        })
        .finally(() => setLoading(false));
    }
  }, [isOpen, initialData]);

  if (!isOpen || !initialData) return null;

  return (
    <FormModal 
      isOpen={isOpen} 
      onClose={onClose} 
      title={`Lịch sử trạng thái: ${initialData.maLo}`}
    >
        <div className="p-6">
          {loading ? (
            <div className="py-8 flex justify-center text-gray-400">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : history.length === 0 ? (
            <div className="text-center text-gray-500 py-4">Chưa có lịch sử trạng thái nào.</div>
          ) : (
            <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
              {history.map((item, index) => (
                <div key={item.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-primary-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
                    <span className="text-xs font-bold">{history.length - index}</span>
                  </div>
                  <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-1">
                      <div className="font-bold text-slate-900">{item.trangThaiMoi}</div>
                      <time className="text-xs font-medium text-slate-500">{format(new Date(item.createdAt), "dd/MM/yyyy HH:mm")}</time>
                    </div>
                    <div className="text-sm text-slate-600 mb-2">Người thực hiện: <span className="font-medium text-slate-800">{item.nguoiThucHien || 'Hệ thống'}</span></div>
                    {item.ghiChu && <div className="text-sm bg-slate-50 p-2 rounded text-slate-700 italic border border-slate-100">{item.ghiChu}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="px-6 py-4 border-t flex justify-end gap-3 bg-gray-50 rounded-b-xl">
          <button type="button" onClick={onClose} className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition bg-white">Đóng</button>
        </div>
    </FormModal>
  );
}

