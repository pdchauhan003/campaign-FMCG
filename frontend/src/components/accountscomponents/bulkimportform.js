"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import { useBulkImportAccounts } from "@/queries/useAccounts";
import { parseCsvAccounts } from "@/handlers/csvHandlers";

export default function BulkImportForm({ title, apiBase, backHref }) {
    const router = useRouter();
    const { showToast } = useToast();

    const [parsedRows, setParsedRows] = useState([]);
    const [fileName, setFileName] = useState("");
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    const bulkImportMutation = useBulkImportAccounts(apiBase);
    const uploading = bulkImportMutation.isPending;

    const handleFileChange = async (e) => {
        setError("");
        setResult(null);
        const file = e.target.files?.[0];
        if (!file) return;

        setFileName(file.name);
        const text = await file.text();
        const rows = parseCsvAccounts(text);

        if (rows.length === 0) {
            setError("No valid rows found. CSV must have columns: name,email,appPassword");
            setParsedRows([]);
            return;
        }

        setParsedRows(rows);
    };

    const handleImport = async (e) => {
        e.preventDefault();
        if (parsedRows.length === 0) {
            setError("Please select a valid CSV file first.");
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
                Upload a CSV file with columns: <span className="font-mono text-slate-800">name,email,appPassword</span>.
                Each account is verified with its App Password before being added.
            </p>

            {error && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                    {error}
                </p>
            )}

            <form onSubmit={handleImport} className="space-y-4">
                <div>
                    <input
                        type="file"
                        accept=".csv,text/csv"
                        onChange={handleFileChange}
                        className="w-full text-sm text-slate-800 border border-slate-300 rounded-lg p-2 bg-white file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                    />
                    {fileName && (
                        <p className="text-xs text-slate-600 mt-1.5">
                            Selected: {fileName} ({parsedRows.length} row(s) ready to verify)
                        </p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={uploading || parsedRows.length === 0}
                    className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                >
                    {uploading ? "Verifying & Importing..." : "Verify & Import Accounts"}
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
                    CSV Format Guide
                </h3>
                <p className="text-xs text-slate-600">
                    Include a header row with:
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
