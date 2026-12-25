"use client";

import { useMemo, useRef } from "react";
import { flexRender, getCoreRowModel, useReactTable } from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";

/**
 * Reusable DataTable powered by TanStack Table + TanStack Virtual.
 * Virtualizes row rendering automatically for larger page sizes (e.g. 50/100 rows)
 * while keeping standard table layout for compact pages.
 */
export default function DataTable({
    columns = [],
    data = [],
    loading = false,
    pagination = null,
    onPageChange,
    onLimitChange,
    onRowClick,
    onEndReached,
    emptyMessage = "No records found.",
    rowKey = "_id"
}) {
    const isInitialLoad = loading && data.length === 0;
    const isRefetching = loading && data.length > 0;

    const tableColumns = useMemo(
        () =>
            columns.map((col) => ({
                id: col.key,
                accessorFn: (row) => row?.[col.key],
                header: () => col.label,
                cell: (info) =>
                    col.render
                        ? col.render(info.row.original, info.row.index)
                        : info.getValue(),
                meta: {
                    headerClassName: col.headerClassName || "",
                    cellClassName: col.cellClassName || "",
                    stopPropagation: Boolean(col.stopPropagation)
                }
            })),
        [columns]
    );

    const table = useReactTable({
        data,
        columns: tableColumns,
        getCoreRowModel: getCoreRowModel(),
        getRowId: (row, idx) => String(row?.[rowKey] ?? idx)
    });

    const rows = table.getRowModel().rows;
    const scrollContainerRef = useRef(null);
    const shouldVirtualize = !isInitialLoad && rows.length > 25;

    const rowVirtualizer = useVirtualizer({
        count: rows.length,
        getScrollElement: () => scrollContainerRef.current,
        estimateSize: () => 52,
        overscan: 8,
        enabled: shouldVirtualize
    });

    const virtualItems = shouldVirtualize ? rowVirtualizer.getVirtualItems() : [];
    const paddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0;
    const paddingBottom =
        virtualItems.length > 0
            ? rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end
            : 0;

    const renderRow = (row) => (
        <tr
            key={row.id}
            onClick={onRowClick ? () => onRowClick(row.original) : undefined}
            className={`transition-all duration-150 ${
                onRowClick ? "hover:bg-blue-50/50 cursor-pointer" : "hover:bg-slate-50"
            }`}
        >
            {row.getVisibleCells().map((cell) => {
                const meta = cell.column.columnDef.meta || {};
                return (
                    <td
                        key={cell.id}
                        onClick={meta.stopPropagation ? (e) => e.stopPropagation() : undefined}
                        className={`px-4 py-3 ${meta.cellClassName}`}
                    >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                );
            })}
        </tr>
    );

    return (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            {/* Smooth top progress indicator while updating without unmounting the table */}
            <div className="h-0.5 w-full bg-slate-100 overflow-hidden">
                {isRefetching && (
                    <div className="h-full w-1/3 bg-blue-600 animate-progress-slide rounded-full" />
                )}
            </div>

            <div
                ref={scrollContainerRef}
                onScroll={
                    shouldVirtualize && onEndReached
                        ? (e) => {
                              const el = e.currentTarget;
                              if (el.scrollHeight - el.scrollTop - el.clientHeight < 200) {
                                  onEndReached();
                              }
                          }
                        : undefined
                }
                className={`overflow-x-auto no-scrollbar ${
                    shouldVirtualize ? "max-h-[560px] overflow-y-auto" : ""
                }`}
            >
                <table className="w-full text-left text-sm min-w-[640px]">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 sticky top-0 z-10">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <tr key={headerGroup.id}>
                                {headerGroup.headers.map((header) => {
                                    const meta = header.column.columnDef.meta || {};
                                    return (
                                        <th
                                            key={header.id}
                                            className={`px-4 py-3 font-medium ${meta.headerClassName}`}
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

                    <tbody
                        className={`divide-y divide-slate-200 text-slate-800 transition-opacity duration-150 ${
                            isRefetching ? "opacity-60" : "opacity-100"
                        }`}
                    >
                        {isInitialLoad ? (
                            Array.from({ length: 5 }).map((_, rowIdx) => (
                                <tr key={`skeleton-${rowIdx}`}>
                                    {columns.map((col) => (
                                        <td key={col.key} className="px-4 py-3.5">
                                            <div className="skeleton h-3.5 rounded w-3/4" />
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : rows.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={columns.length}
                                    className="px-4 py-8 text-center text-sm text-slate-500"
                                >
                                    {emptyMessage}
                                </td>
                            </tr>
                        ) : shouldVirtualize ? (
                            <>
                                {paddingTop > 0 && (
                                    <tr>
                                        <td style={{ height: `${paddingTop}px` }} colSpan={columns.length} />
                                    </tr>
                                )}
                                {virtualItems.map((virtualRow) => renderRow(rows[virtualRow.index]))}
                                {paddingBottom > 0 && (
                                    <tr>
                                        <td style={{ height: `${paddingBottom}px` }} colSpan={columns.length} />
                                    </tr>
                                )}
                            </>
                        ) : (
                            rows.map(renderRow)
                        )}
                    </tbody>
                </table>
            </div>

            {pagination && (
                <div className="border-t border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600 bg-slate-50">
                    <div className="flex items-center gap-2">
                        <span>Rows per page:</span>
                        <select
                            value={pagination.limit}
                            onChange={(e) => onLimitChange?.(Number(e.target.value))}
                            className="border border-slate-300 rounded-lg px-2 py-1 text-sm bg-white text-slate-900"
                        >
                            <option value={5}>5</option>
                            <option value={10}>10</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                        </select>
                        <span className="text-xs text-slate-500">
                            Total: {pagination.total}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={pagination.page <= 1 || loading}
                            onClick={() => onPageChange?.(Math.max(1, pagination.page - 1))}
                            className="px-3 py-1 border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                            Previous
                        </button>
                        <span className="text-xs">
                            Page {pagination.page} of {pagination.totalPages}
                        </span>
                        <button
                            type="button"
                            disabled={pagination.page >= pagination.totalPages || loading}
                            onClick={() => onPageChange?.(pagination.page + 1)}
                            className="px-3 py-1 border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
