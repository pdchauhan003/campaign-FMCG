"use client";

import { useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import { useImportLeads } from "@/queries/useLeads";
import SheetImportMapper from "@/components/common/sheetimportmapper";

const LEAD_FIELD_DEFS = [
    { key: "name", label: "Name", required: true, aliases: ["full name", "fullname", "contact name", "lead name"] },
    { key: "email", label: "Email", required: true, aliases: ["e-mail", "email address", "mail"] },
    { key: "phone", label: "Phone", required: false, aliases: ["phone number", "mobile", "telephone"] },
    { key: "company", label: "Company", required: false, aliases: ["organization", "org", "company name"] },
    { key: "country", label: "Country", required: false, aliases: ["nation", "location"] },
    { key: "industry", label: "Industry", required: false, aliases: ["sector"] },
    { key: "source", label: "Source", required: false, aliases: ["lead source"] },
    { key: "status", label: "Status", required: false, aliases: ["lead status"] },
    { key: "tags", label: "Tags", required: false, aliases: ["labels"] }
];

const transformLeadRow = (record) => {
    if (!record.name || !record.email) return null;
    return {
        name: record.name,
        email: record.email,
        phone: record.phone || "",
        company: record.company || "",
        country: record.country || "",
        industry: record.industry || "",
        source: (record.source || "website").toLowerCase(),
        status: (record.status || "new").toLowerCase(),
        tags: record.tags
            ? record.tags
                  .split(/[;,]/)
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .slice(0, 5)
            : []
    };
};

export default function ImportLeadsForm() {
    const router = useRouter();
    const { showToast } = useToast();

    const [rows, setRows] = useState([]);
    const [missingRequired, setMissingRequired] = useState([]);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    const importLeadsMutation = useImportLeads();
    const uploading = importLeadsMutation.isPending;

    const handleMappedRowsChange = useCallback((mapped, missing) => {
        setRows(mapped);
        setMissingRequired(missing);
    }, []);

    const handleImport = async (e) => {
        e.preventDefault();
        if (missingRequired.length > 0) {
            setError(`Please map required columns: ${missingRequired.join(", ")}`);
            return;
        }
        if (rows.length === 0) return;

        setError("");
        try {
            const data = await importLeadsMutation.mutateAsync(rows);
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
        }
    };

    return (
        <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-6 animate-slide-up">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h2 className="text-lg font-semibold text-slate-900">
                        Import Leads (CSV / Excel)
                    </h2>
                    <Link href="/leads" className="text-sm text-blue-600 hover:underline">
                        Back
                    </Link>
                </div>

                <p className="text-xs text-slate-600">
                    Upload a <strong>.csv</strong>, <strong>.xlsx</strong>, or <strong>.xls</strong> file,
                    select a sheet, and map your columns before importing.
                </p>

                {error && (
                    <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                        {error}
                    </p>
                )}

                <form onSubmit={handleImport} className="space-y-4">
                    <SheetImportMapper
                        fieldDefs={LEAD_FIELD_DEFS}
                        transformRow={transformLeadRow}
                        onMappedRowsChange={handleMappedRowsChange}
                        onError={setError}
                    />

                    <button
                        type="submit"
                        disabled={uploading || rows.length === 0 || missingRequired.length > 0}
                        className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-all cursor-pointer"
                    >
                        {uploading ? "Importing..." : `Upload & Import ${rows.length} Lead(s)`}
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

            <aside className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-3 h-fit">
                <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-200 pb-2.5">
                    CSV / Excel Format Guide
                </h3>
                <p className="text-xs text-slate-600">
                    Supported formats: <span className="font-mono">.csv, .xlsx, .xls</span>
                </p>
                <p className="text-xs text-slate-600">
                    Required fields: <span className="font-mono">Name, Email</span>
                </p>
                <pre className="text-[11px] bg-slate-50 border border-slate-200 rounded-lg p-3 overflow-x-auto text-slate-800">
name,email,phone,company,country,industry{"\n"}Jane Doe,jane@acme.com,+123456,Acme,USA,SaaS
                </pre>
            </aside>
        </div>
    );
}
