"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { MoveHorizontal } from "lucide-react";
import clsx from "clsx";
import { useMouseDragScroll } from "@/hooks/useMouseDragScroll";

interface DataTableProps<TData> {
  columns: any[];
  data: TData[];
  loading?: boolean;
  emptyMessage?: string;
  onRowDoubleClick?: (row: TData) => void;
  onRowClick?: (row: TData) => void;
  selectedRowId?: number | string;
  isCompact?: boolean;
  stickyFirstColumns?: number; // Number of columns to freeze on the left (default: 0)
  minTableWidth?: string; // Minimum width of the table (default: min-w-full)
}

export default function DataTable<TData>({
  columns,
  data,
  loading = false,
  emptyMessage = "Không có dữ liệu",
  onRowDoubleClick,
  onRowClick,
  selectedRowId,
  isCompact,
  stickyFirstColumns = 0,
  minTableWidth = "min-w-full",
}: DataTableProps<TData>) {
  const { containerRef, isDraggingRef } = useMouseDragScroll<HTMLDivElement>({ dragSpeed: 1 });
  const topScrollRef = useRef<HTMLDivElement>(null);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [showTopScroll, setShowTopScroll] = useState(false);
  const isSyncingScroll = useRef(false);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  // Calculate and update scrollWidth for top scrollbar
  const updateScrollDimensions = useCallback(() => {
    if (containerRef.current) {
      const sw = containerRef.current.scrollWidth;
      const cw = containerRef.current.clientWidth;
      setScrollWidth(sw);
      setShowTopScroll(sw > cw + 10);
    }
  }, [containerRef]);

  useEffect(() => {
    updateScrollDimensions();
    const ro = new ResizeObserver(() => {
      updateScrollDimensions();
    });
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener("resize", updateScrollDimensions);

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", updateScrollDimensions);
    };
  }, [updateScrollDimensions, data, columns]);

  // Synchronize top scrollbar -> container
  const handleTopScroll = () => {
    if (isSyncingScroll.current) return;
    if (containerRef.current && topScrollRef.current) {
      isSyncingScroll.current = true;
      containerRef.current.scrollLeft = topScrollRef.current.scrollLeft;
      requestAnimationFrame(() => {
        isSyncingScroll.current = false;
      });
    }
  };

  // Synchronize container -> top scrollbar
  const handleContainerScroll = () => {
    if (isSyncingScroll.current) return;
    if (containerRef.current && topScrollRef.current) {
      isSyncingScroll.current = true;
      topScrollRef.current.scrollLeft = containerRef.current.scrollLeft;
      requestAnimationFrame(() => {
        isSyncingScroll.current = false;
      });
    }
  };

  // Enable Shift + Mouse Wheel horizontal scrolling (familiar Excel/Sheets interaction)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.shiftKey) {
        if (e.deltaY !== 0) {
          el.scrollLeft += e.deltaY;
          e.preventDefault();
        }
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", handleWheel);
    };
  }, [containerRef]);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* THANH KÉO NGANG PHÍA TRÊN (TOP SCROLLBAR) - LUÔN HIỂN THỊ Ở TRÊN ĐẦU BẢNG */}
      {showTopScroll && (
        <div className="sticky top-0 z-30 bg-slate-100/95 backdrop-blur-sm border-b border-gray-200 px-3 py-1.5 flex items-center gap-2 select-none">
          <div className="flex items-center gap-1.5 text-slate-700 font-semibold text-xs shrink-0">
            <MoveHorizontal className="w-4 h-4 text-blue-600" />
            <span>Thanh kéo ngang trên:</span>
          </div>
          <div 
            ref={topScrollRef}
            onScroll={handleTopScroll}
            className="flex-1 overflow-x-auto overflow-y-hidden custom-scrollbar h-3 cursor-pointer"
            title="Kéo hoặc cuộn ngang tại đây"
          >
            <div style={{ width: scrollWidth, height: "1px" }} />
          </div>
          <span className="text-[11px] text-slate-400 italic hidden sm:inline shrink-0">
            (Có thể nhấn giữ chuột trái trên bảng để kéo ngang)
          </span>
        </div>
      )}

      {/* VÙNG BẢNG DỮ LIỆU - HỖ TRỢ KÉO NGANG BẰNG CHUỘT TRỰC TIẾP */}
      <div 
        ref={containerRef}
        onScroll={handleContainerScroll}
        className="w-full overflow-x-auto custom-scrollbar cursor-grab active:cursor-grabbing select-none"
      >
        <table className={clsx("w-full text-left text-gray-700 table-auto border-collapse", minTableWidth, isCompact ? "text-xs" : "text-sm")}>
          <thead className="text-xs text-slate-700 bg-slate-50 uppercase font-semibold border-b border-gray-200 sticky top-0 z-20">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header, colIndex) => {
                  const isActions = header.id === "actions";
                  const isStickyCol0 = stickyFirstColumns >= 1 && colIndex === 0;
                  const isStickyCol1 = stickyFirstColumns >= 2 && colIndex === 1;

                  return (
                    <th 
                      key={header.id} 
                      className={clsx(
                        isCompact ? "px-2.5 py-2" : "px-4 py-3",
                        "border-r last:border-r-0 border-gray-200 whitespace-nowrap select-none bg-slate-50",
                        isStickyCol0 && "sticky left-0 bg-slate-50 z-20 shadow-[1px_0_0_0_#e2e8f0]",
                        isStickyCol1 && "sticky left-[64px] bg-slate-50 z-20 shadow-[2px_0_4px_rgba(0,0,0,0.06)] border-r-2 border-slate-300",
                        isActions && stickyFirstColumns > 0 && "sticky right-0 bg-slate-50 z-20 shadow-[-2px_0_4px_rgba(0,0,0,0.06)] border-l-2 border-slate-300"
                      )}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-8 text-gray-500 animate-pulse">
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => {
                const isSelected = (row.original as any).id === selectedRowId;
                const stickyBg = isSelected 
                  ? "bg-blue-100" 
                  : "bg-white group-hover:bg-slate-50";

                return (
                  <tr
                    key={row.id}
                    className={clsx(
                      "transition-colors group",
                      isSelected ? "bg-blue-100/60" : "hover:bg-slate-50",
                      (onRowDoubleClick || onRowClick) && "cursor-pointer"
                    )}
                    onDoubleClick={() => {
                      if (isDraggingRef.current) return;
                      if (onRowDoubleClick) onRowDoubleClick(row.original);
                    }}
                    onClick={() => {
                      if (isDraggingRef.current) return;
                      if (onRowClick) onRowClick(row.original);
                    }}
                  >
                    {row.getVisibleCells().map((cell, colIndex) => {
                      const isActions = cell.column.id === "actions";
                      const isStickyCol0 = stickyFirstColumns >= 1 && colIndex === 0;
                      const isStickyCol1 = stickyFirstColumns >= 2 && colIndex === 1;

                      return (
                        <td 
                          key={cell.id} 
                          className={clsx(
                            isCompact ? "px-2.5 py-1.5" : "px-4 py-3",
                            "align-middle whitespace-nowrap border-r last:border-r-0 border-gray-100",
                            isStickyCol0 && "sticky left-0 z-10 shadow-[1px_0_0_0_#e2e8f0]",
                            isStickyCol0 && stickyBg,
                            isStickyCol1 && "sticky left-[64px] z-10 shadow-[2px_0_4px_rgba(0,0,0,0.06)] border-r-2 border-slate-300",
                            isStickyCol1 && stickyBg,
                            isActions && stickyFirstColumns > 0 && "sticky right-0 z-10 shadow-[-2px_0_4px_rgba(0,0,0,0.06)] border-l-2 border-slate-300",
                            isActions && stickyFirstColumns > 0 && stickyBg
                          )}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      );
                    })}
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={columns.length} className="text-center py-8 text-gray-500">
                  {emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
