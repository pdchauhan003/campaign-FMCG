"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import { useBulkImportAccounts } from "@/queries/useAccounts";
import SheetImportMapper from "@/components/common/sheetimportmapper";

const ACCOUNT_FIELD_DEFS = [
    { key: "name", label: "Name", required: true, aliases: ["account name", "display name", "sender name"] },
    { key: "email", label: "Email", required: true, aliases: ["e-mail", "email address", "smtp user"] },
    {
        key: "appPassword",
        label: "App Password",
        required: true,
        aliases: ["app_password", "app-password", "password", "pass"]
    },
    { key: "category", label: "Category", required: false, aliases: ["provider", "type"] }
];

const transformAccountRow = (record) => {
    if (!record.name || !record.email || !record.appPassword) return null;
    return {
        name: record.name,
        email: record.email,
        appPassword: record.appPassword,
        ...(record.category ? { category: record.category.toLowerCase() } : {})
    };
};

export default function BulkImportForm({ title, apiBase, backHref }) {
    const router = useRouter();
    const { showToast } = useToast();

    const [parsedRows, setParsedRows] = useState([]);
    const [missingRequired, setMissingRequired] = useState([]);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    const bulkImportMutation = useBulkImportAccounts(apiBase);
    const uploading = bulkImportMutation.isPending;

    const handleMappedRowsChange = useCallback((mapped, missing) => {
        setParsedRows(mapped);
        setMissingRequired(missing);
    }, []);

    const handleImport = async (e) => {
        e.preventDefault();
        if (missingRequired.length > 0) {
            setError(`Please map required columns: ${missingRequired.join(", ")}`);
            return;
        }
        if (parsedRows.length === 0) {
            setError("Please select a valid CSV or Excel file first.");
            return;
        }

        setError("");
        setResult(null);
        try {
            const data = await bulkImportMutation.mutateAsync(parsedRows);
            setResult(data);
            showToast(
                `Verified & added ${data?.insertedCount ?? 0} account(s). Skipped ${data?.skippedCount ?? 0}.`,
                "success"
            );
            if ((data?.skippedCount ?? 0) === 0) {
                router.push(backHref);
            }
        } catch (err) {
            const msg = err.response?.data?.message || "Bulk import failed.";
            setError(msg);
            showToast(msg, "error");
        }
    };

    return (
        <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-6 animate-slide-up">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                    <Link href={backHref} className="text-sm text-blue-600 hover:underline">
                        Back
                    </Link>
                </div>

                <p className="text-xs text-slate-600">
                    Upload a <strong>.csv</strong>, <strong>.xlsx</strong>, or <strong>.xls</strong> file,
                    select a sheet, and map columns (<span className="font-mono text-slate-800">Name, Email, App Password</span>).
                    Each account is verified before being added.
                </p>

                {error && (
                    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                        {error}
                    </p>
                )}

                <form onSubmit={handleImport} className="space-y-4">
                    <SheetImportMapper
                        fieldDefs={ACCOUNT_FIELD_DEFS}
                        transformRow={transformAccountRow}
                        onMappedRowsChange={handleMappedRowsChange}
                        onError={setError}
                    />

                    <button
                        type="submit"
                        disabled={uploading || parsedRows.length === 0 || missingRequired.length > 0}
                        className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                    >
                        {uploading
                            ? "Verifying & Importing..."
                            : `Verify & Import ${parsedRows.length} Account(s)`}
                    </button>
                </form>

                {result && (
                    <div className="border-t border-slate-200 pt-3 space-y-2 text-xs text-slate-700">
                        <p>
                            Added: <strong>{result.insertedCount}</strong> | Retried:{" "}
                            <strong>{result.retriedCount ?? 0}</strong> | Skipped:{" "}
                            <strong>{result.skippedCount}</strong>
                        </p>
                        {result.skipped?.length > 0 && (
                            <ul className="space-y-1 max-h-40 overflow-y-auto text-red-600">
                                {result.skipped.map((item, idx) => (
                                    <li key={idx}>
                                        [{item.status === "invalid" ? "Invalid" : "Duplicate"}]{" "}
                                        {item.email}: {item.reason}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>

            <aside className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3 h-fit">
                <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2.5">
                    CSV / Excel Format Guide
                </h3>
                <p className="text-xs text-slate-600">
                    Supported formats: <span className="font-mono">.csv, .xlsx, .xls</span>
                </p>
                <pre className="text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-3 overflow-x-auto text-slate-800">
name,email,appPassword{"\n"}Sender 1,user@gmail.com,xxxx xxxx xxxx xxxx
                </pre>
                <p className="text-xs text-slate-500">
                    Invalid accounts are retried once automatically and skipped if unreachable.
                </p>
            </aside>
        </div>
    );
}
