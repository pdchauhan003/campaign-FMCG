"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/api/api";
import { useToast } from "@/context/toastprovider";

export default function BulkImportForm({ title, apiBase, backHref }) {
    const router = useRouter();
    const { showToast } = useToast();

    const [parsedRows, setParsedRows] = useState([]);
    const [fileName, setFileName] = useState("");
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    const parseCsvAccounts = (text) => {
        const lines = text
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter(Boolean);

        if (lines.length === 0) return [];

        const firstCols = lines[0].split(",").map((c) => c.trim().toLowerCase());
        const hasHeader =
            firstCols.includes("name") &&
            firstCols.includes("email") &&
            (firstCols.includes("apppassword") ||
                firstCols.includes("app_password") ||
                firstCols.includes("app-password"));

        const startIndex = hasHeader ? 1 : 0;
        const rows = [];

        for (let i = startIndex; i < lines.length; i++) {
            const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
            if (cols.length >= 3 && cols[0] && cols[1] && cols[2]) {
                rows.push({
                    name: cols[0],
                    email: cols[1],
                    appPassword: cols[2],
                    ...(cols[3] ? { category: cols[3].toLowerCase() } : {})
                });
            }
        }

        return rows;
    };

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

        setUploading(true);
        setError("");
        setResult(null);
        try {
            const res = await api.post(`${apiBase}/bulk-import`, {
                accounts: parsedRows
            });
            const data = res.data?.data;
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
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-4 animate-slide-up">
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
    );
}
