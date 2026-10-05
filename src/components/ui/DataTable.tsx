"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  ColumnDef,
} from "@tanstack/react-table";
import clsx from "clsx";

interface DataTableProps<TData> {
  columns: any[];
  data: TData[];
  loading?: boolean;
  emptyMessage?: string;
  onRowDoubleClick?: (row: TData) => void;
}

export default function DataTable<TData>({
  columns,
  data,
  loading = false,
  emptyMessage = "Không có dữ liệu",
  onRowDoubleClick,
}: DataTableProps<TData>) {
  
  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="w-full">
        <table className="w-full text-sm text-left text-gray-700">
          <thead className="text-xs text-slate-700 bg-slate-50 uppercase font-semibold border-b">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const isActions = header.id === "actions";
                  return (
                    <th 
                      key={header.id} 
                      className={clsx(
                        "px-4 py-3 border-r last:border-r-0 border-gray-100",
                        isActions && "sticky right-0 bg-slate-50 z-20 w-[80px]"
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
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-8 text-gray-500 animate-pulse">
                  Đang tải dữ liệu...
                </td>
              </tr>
            ) : table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={clsx(
                    "border-b last:border-0 hover:bg-slate-50 transition-colors group",
                    onRowDoubleClick && "cursor-pointer"
                  )}
                  onDoubleClick={() => onRowDoubleClick && onRowDoubleClick(row.original)}
                >
                  {row.getVisibleCells().map((cell) => {
                    const isActions = cell.column.id === "actions";
                    return (
                      <td 
                        key={cell.id} 
                        className={clsx(
                          "px-4 py-3 align-middle",
                          isActions && "sticky right-0 bg-white group-hover:bg-slate-50 z-10 group-hover:z-30 transition-all"
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    );
                  })}
                </tr>
              ))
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