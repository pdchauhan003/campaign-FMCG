"use client";

/**
 * Reusable, zero-blink DataTable for all pages (Warm-up Pool, Warm-up Account, Leads, Campaigns).
 * Keeps the table header and previous rows mounted while fetching new data.
 */
export default function DataTable({
    columns = [],
    data = [],
    loading = false,
    pagination = null,
    onPageChange,
    onLimitChange,
    onRowClick,
    emptyMessage = "No records found.",
    rowKey = "_id"
}) {
    const isInitialLoad = loading && data.length === 0;
    const isRefetching = loading && data.length > 0;

    return (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            {/* Smooth top progress indicator while updating without unmounting the table */}
            <div className="h-0.5 w-full bg-slate-100 overflow-hidden">
                {isRefetching && (
                    <div className="h-full w-1/3 bg-blue-600 animate-progress-slide rounded-full" />
                )}
            </div>

            <div className="overflow-x-auto no-scrollbar">
                <table className="w-full text-left text-sm min-w-[640px]">
                    <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                            {columns.map((col) => (
                                <th
                                    key={col.key}
                                    className={`px-4 py-3 font-medium ${col.headerClassName || ""}`}
                                >
                                    {col.label}
                                </th>
                            ))}
                        </tr>
                    </thead>

                    <tbody
                        className={`divide-y divide-slate-200 text-slate-800 transition-opacity duration-150 ${
                            isRefetching ? "opacity-60" : "opacity-100"
                        }`}
                    >
                        {isInitialLoad ? (
                            Array.from({ length: 5 }).map((_, rowIdx) => (
                                <tr key={`skeleton-${rowIdx}`} className="animate-pulse">
                                    {columns.map((col) => (
                                        <td key={col.key} className="px-4 py-3.5">
                                            <div className="h-3.5 bg-slate-200/70 rounded w-3/4" />
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : data.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={columns.length}
                                    className="px-4 py-8 text-center text-sm text-slate-500"
                                >
                                    {emptyMessage}
                                </td>
                            </tr>
                        ) : (
                            data.map((row, index) => (
                                <tr
                                    key={row[rowKey] || index}
                                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                                    className={`transition-all duration-150 ${
                                        onRowClick
                                            ? "hover:bg-blue-50/50 cursor-pointer"
                                            : "hover:bg-slate-50"
                                    }`}
                                >
                                    {columns.map((col) => (
                                        <td
                                            key={col.key}
                                            onClick={
                                                col.stopPropagation
                                                    ? (e) => e.stopPropagation()
                                                    : undefined
                                            }
                                            className={`px-4 py-3 ${col.cellClassName || ""}`}
                                        >
                                            {col.render ? col.render(row, index) : row[col.key]}
                                        </td>
                                    ))}
                                </tr>
                            ))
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
