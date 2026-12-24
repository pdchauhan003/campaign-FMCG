"use client";

import { useState, useMemo, useEffect } from "react";
import {
    autoMapColumns,
    buildMappedRows,
    parseSpreadsheetFile
} from "@/handlers/sheetHandlers";
import AnimatedSelect from "@/components/common/animatedselect";
import DataTable from "@/components/common/datatable";

/**
 * Centralized CSV & Excel (.xlsx, .xls) importer with sheet selection,
 * interactive column mapping, and live data preview.
 */
export default function SheetImportMapper({
    fieldDefs = [],
    transformRow,
    onMappedRowsChange,
    onError
}) {
    const [workbookData, setWorkbookData] = useState(null);
    const [activeSheet, setActiveSheet] = useState("");
    const [mapping, setMapping] = useState({});

    const currentSheetData = useMemo(() => {
        if (!workbookData || !activeSheet) return { headers: [], rows: [] };
        return workbookData.sheets[activeSheet] || { headers: [], rows: [] };
    }, [workbookData, activeSheet]);

    const missingRequired = useMemo(
        () => fieldDefs.filter((f) => f.required && !mapping[f.key]).map((f) => f.label),
        [fieldDefs, mapping]
    );

    const mappedRows = useMemo(() => {
        if (currentSheetData.rows.length === 0) return [];
        return buildMappedRows(currentSheetData.rows, mapping, transformRow);
    }, [currentSheetData.rows, mapping, transformRow]);

    useEffect(() => {
        onMappedRowsChange?.(mappedRows, missingRequired);
    }, [mappedRows, missingRequired, onMappedRowsChange]);

    const handleFileChange = async (e) => {
        onError?.("");
        const file = e.target.files?.[0];
        if (!file) return;

        try {
            const parsed = await parseSpreadsheetFile(file);
            if (parsed.sheetNames.length === 0) {
                onError?.("No sheets found in the uploaded file.");
                setWorkbookData(null);
                setActiveSheet("");
                setMapping({});
                return;
            }

            const firstSheet = parsed.sheetNames[0];
            const firstHeaders = parsed.sheets[firstSheet]?.headers || [];
            if (firstHeaders.length === 0) {
                onError?.("The uploaded sheet appears to be empty.");
                setWorkbookData(null);
                setActiveSheet("");
                setMapping({});
                return;
            }

            setWorkbookData(parsed);
            setActiveSheet(firstSheet);
            setMapping(autoMapColumns(firstHeaders, fieldDefs));
        } catch {
            onError?.("Failed to read file. Please upload a valid CSV or Excel (.xlsx / .xls) file.");
            setWorkbookData(null);
            setActiveSheet("");
            setMapping({});
        }
    };

    const handleSheetChange = (nextSheet) => {
        setActiveSheet(nextSheet);
        const nextHeaders = workbookData?.sheets[nextSheet]?.headers || [];
        setMapping(autoMapColumns(nextHeaders, fieldDefs));
    };

    const headerOptions = useMemo(
        () => [
            { value: "", label: "— Skip / Not Mapped —" },
            ...currentSheetData.headers.map((h) => ({ value: h, label: h }))
        ],
        [currentSheetData.headers]
    );

    const previewColumns = useMemo(
        () =>
            fieldDefs
                .filter((f) => Boolean(mapping[f.key]))
                .slice(0, 6)
                .map((f) => ({
                    key: f.key,
                    label: f.label,
                    render: (row) => {
                        const val = row[f.key];
                        if (Array.isArray(val)) return val.join(", ") || "—";
                        return val || "—";
                    }
                })),
        [fieldDefs, mapping]
    );

    return (
        <div className="space-y-4">
            <div>
                <input
                    type="file"
                    accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
                    onChange={handleFileChange}
                    className="w-full text-sm text-slate-800 border border-slate-300 rounded-lg p-2 bg-white file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                />
                {workbookData && (
                    <p className="text-xs text-slate-600 mt-1.5">
                        Selected: <strong>{workbookData.fileName}</strong> •{" "}
                        {mappedRows.length} valid row(s) ready
                    </p>
                )}
            </div>

            {workbookData && workbookData.sheetNames.length > 1 && (
                <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-xs font-medium text-slate-700">Select Excel Sheet:</span>
                    <AnimatedSelect
                        value={activeSheet}
                        onChange={(e) => handleSheetChange(e.target.value)}
                        options={workbookData.sheetNames.map((name) => ({
                            value: name,
                            label: name
                        }))}
                        className="w-56"
                    />
                </div>
            )}

            {workbookData && currentSheetData.headers.length > 0 && (
                <div className="space-y-3 border border-slate-200 rounded-xl p-4 bg-slate-50/70">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide">
                            Manage &amp; Map Sheet Columns
                        </h3>
                        {missingRequired.length > 0 && (
                            <span className="text-xs text-red-600 font-medium">
                                Required: {missingRequired.join(", ")}
                            </span>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {fieldDefs.map((field) => (
                            <div key={field.key} className="space-y-1">
                                <label className="block text-xs font-medium text-slate-700">
                                    {field.label}
                                    {field.required && <span className="text-red-500 ml-0.5">*</span>}
                                </label>
                                <AnimatedSelect
                                    value={mapping[field.key] || ""}
                                    onChange={(e) =>
                                        setMapping((prev) => ({
                                            ...prev,
                                            [field.key]: e.target.value
                                        }))
                                    }
                                    options={headerOptions}
                                />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {workbookData && previewColumns.length > 0 && mappedRows.length > 0 && (
                <div className="space-y-2">
                    <p className="text-xs font-medium text-slate-600">
                        Preview (first {Math.min(5, mappedRows.length)} of {mappedRows.length} rows):
                    </p>
                    <DataTable
                        columns={previewColumns}
                        data={mappedRows.slice(0, 5)}
                        rowKey="email"
                        emptyMessage="No mapped rows to preview."
                    />
                </div>
            )}
        </div>
    );
}
