"use client";

import { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { FileSpreadsheet, Download, Upload, X, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { CATALOG_IMPORT_CONFIG, CatalogEntityKey } from "@/lib/catalogImportConfig";

export default function CatalogExcelImportButton({
  entity,
  onSuccess,
}: {
  entity: CatalogEntityKey;
  onSuccess: () => void;
}) {
  const config = CATALOG_IMPORT_CONFIG[entity];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [resultMsg, setResultMsg] = useState("");

  const handleDownloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([config.headers, config.sampleRow]);
    ws["!cols"] = config.headers.map((h, idx) => ({
      wch: Math.max(h.length + 4, (config.sampleRow[idx] || "").length + 4, 16),
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "MauNhap");
    XLSX.writeFile(wb, `Mau_nhap_${entity}.xlsx`);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setErrorMsg("");
    setResultMsg("");
    setImporting(true);

    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: "array" });
      const firstSheetName = wb.SheetNames[0];
      if (!firstSheetName) {
        setErrorMsg("File Excel không có sheet nào.");
        return;
      }

      const ws = wb.Sheets[firstSheetName];
      const matrix = XLSX.utils.sheet_to_json<any[]>(ws, { header: 1, defval: "" });
      if (!matrix.length) {
        setErrorMsg("Sheet đầu tiên đang trống.");
        return;
      }

      const actualHeaders = (matrix[0] || []).map((c) => String(c ?? "").trim());
      // Trim trailing empty cells in header row
      while (actualHeaders.length > 0 && actualHeaders[actualHeaders.length - 1] === "") {
        actualHeaders.pop();
      }

      const normHeader = (s: string) => s.trim().replace(/\s+/g, " ").toLocaleLowerCase("vi");
      const expected = config.headers;
      const isMatch =
        actualHeaders.length === expected.length &&
        expected.every((col, idx) => normHeader(actualHeaders[idx] || "") === normHeader(col));

      if (!isMatch) {
        setErrorMsg(
          `Cấu trúc cột không khớp với mẫu nhập!\n• Yêu cầu đúng thứ tự: ${expected.join(" | ")}\n• File hiện tại: ${actualHeaders.join(" | ") || "(Trống)"}`
        );
        return;
      }

      const dataRows = matrix.slice(1).filter((row) =>
        Array.isArray(row) && row.some((c) => String(c ?? "").trim() !== "")
      );

      if (dataRows.length === 0) {
        setErrorMsg("File không có dòng dữ liệu nào bên dưới hàng tiêu đề.");
        return;
      }

      const res = await fetch("/api/danh-muc/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity,
          headers: actualHeaders,
          rows: dataRows,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Nhập Excel thất bại.");
        return;
      }

      setResultMsg(
        `Đã nhập thành công ${json.inserted} bản ghi${json.skipped ? ` (bỏ qua ${json.skipped} dòng trùng hoặc thiếu khóa chính)` : ""}.`
      );
      if (json.inserted > 0) {
        onSuccess();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || "Không thể đọc file Excel.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setErrorMsg("");
          setResultMsg("");
          setIsOpen(true);
        }}
        className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg flex items-center gap-1.5 font-medium shadow-sm transition text-sm cursor-pointer"
        title="Nhập dữ liệu từ Excel"
      >
        <FileSpreadsheet className="w-4 h-4" />
        Nhập Excel
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b">
              <h3 className="text-base font-bold text-gray-800 flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                Nhập Excel — {config.title}
              </h3>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-600 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-1.5">
                <p className="font-semibold text-slate-700">
                  {config.description || "Điều kiện bắt buộc: Các cột phải đúng tên và đúng thứ tự như trên web"}
                </p>
                <p className="text-xs text-slate-600 break-words leading-relaxed">
                  {config.headers.map((h, i) => (
                    <span key={h}>
                      <span className="inline-block bg-white border border-slate-300 px-1.5 py-0.5 rounded font-medium text-slate-800 mr-1 mb-1">
                        {i + 1}. {h}
                      </span>
                    </span>
                  ))}
                </p>
                {config.routingNote && (
                  <p className="text-[11px] text-slate-600 leading-relaxed pt-0.5">
                    {config.routingNote}
                  </p>
                )}
              </div>

              {errorMsg && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-xs whitespace-pre-line flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {resultMsg && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg p-3 text-xs flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{resultMsg}</span>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Tải file mẫu (.xlsx)
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-3.5 py-2 text-xs font-medium text-gray-600 hover:bg-gray-100 rounded-lg"
                  >
                    Đóng
                  </button>
                  <button
                    type="button"
                    disabled={importing}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition cursor-pointer"
                  >
                    {importing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Đang nhập...
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        Chọn file Excel
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
