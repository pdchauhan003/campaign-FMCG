"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/api/api";
import { useToast } from "@/context/toastprovider";

export default function ImportLeadsForm() {
    const router = useRouter();
    const { showToast } = useToast();

    const [rows, setRows] = useState([]);
    const [fileName, setFileName] = useState("");
    const [uploading, setUploading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    const parseCsvLeads = (text) => {
        const lines = text
            .split(/\r?\n/)
            .map((l) => l.trim())
            .filter(Boolean);

        if (lines.length === 0) return [];

        const firstCols = lines[0].split(",").map((c) => c.trim().toLowerCase());
        const hasHeader = firstCols.includes("name") && firstCols.includes("email");
        const startIdx = hasHeader ? 1 : 0;

        const parsed = [];
        for (let i = startIdx; i < lines.length; i++) {
            const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
            if (cols.length >= 2 && cols[0] && cols[1]) {
                parsed.push({
                    name: cols[0],
                    email: cols[1],
                    phone: cols[2] || "",
                    company: cols[3] || "",
                    country: cols[4] || "",
                    industry: cols[5] || "",
                    source: cols[6]?.toLowerCase() || "website",
                    status: cols[7]?.toLowerCase() || "new",
                    tags: cols[8] ? cols[8].split(";").map((t) => t.trim()).filter(Boolean).slice(0, 5) : []
                });
            }
        }
        return parsed;
    };

    const handleFileChange = async (e) => {
        setError("");
        setResult(null);
        const file = e.target.files?.[0];
        if (!file) return;

        setFileName(file.name);
        const text = await file.text();
        const parsed = parseCsvLeads(text);

        if (parsed.length === 0) {
            setError("No valid rows found. CSV must include at least: name,email");
            setRows([]);
            return;
        }
        setRows(parsed);
    };

    const handleImport = async (e) => {
        e.preventDefault();
        if (rows.length === 0) return;

        setUploading(true);
        setError("");
        try {
            const res = await api.post("/leads/bulk-import", { leads: rows });
            const data = res.data?.data;
            setResult(data);
            showToast(
                `Imported ${data?.insertedCount ?? 0} lead(s). Skipped ${data?.skippedCount ?? 0}.`,
                "success"
            );
            if ((data?.skippedCount ?? 0) === 0) {
                router.push("/leads");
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
        <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h2 className="text-lg font-semibold text-slate-900">Import Leads (CSV)</h2>
                <Link href="/leads" className="text-sm text-blue-600 hover:underline">
                    Back
                </Link>
            </div>

            <p className="text-xs text-slate-600">
                CSV columns: <span className="font-mono text-slate-800">name,email,phone,company,country,industry,source,status,tags</span>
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
                            Selected: {fileName} ({rows.length} lead(s) ready)
                        </p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={uploading || rows.length === 0}
                    className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all cursor-pointer"
                >
                    {uploading ? "Importing..." : "Upload & Import Leads"}
                </button>
            </form>

            {result && (
                <div className="border-t border-slate-200 pt-3 text-xs text-slate-700 space-y-1">
                    <p>
                        Added: <strong>{result.insertedCount}</strong> | Skipped:{" "}
                        <strong>{result.skippedCount}</strong>
                    </p>
                </div>
            )}
        </div>
    );
}
