"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/api/api";
import { useToast } from "@/context/toastprovider";
import CampaignStepper from "@/components/campaignstepper";
import DataTable from "@/components/datatable";
import { INDUSTRIES, LEAD_SOURCES, LEAD_STATUSES } from "@/utils/leadconstants";

export default function CampaignLeadStep() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const campaignId = searchParams.get("id");
    const { showToast } = useToast();

    const [leads, setLeads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState([]);
    const [search, setSearch] = useState("");
    const [industry, setIndustry] = useState("all");
    const [source, setSource] = useState("all");
    const [status, setStatus] = useState("all");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
    const [saving, setSaving] = useState(false);

    const abortRef = useRef(null);

    useEffect(() => {
        if (!campaignId) return;
        api.get(`/campaigns/${campaignId}`)
            .then((res) => {
                const c = res.data?.data?.campaign;
                if (c?.leadIds) {
                    setSelectedIds(c.leadIds.map((l) => (typeof l === "string" ? l : l._id)));
                }
            })
            .catch(() => {});
    }, [campaignId]);

    const fetchLeads = useCallback(async () => {
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setLoading(true);
        try {
            const res = await api.get("/leads", {
                params: { search, industry, source, status, page, limit },
                signal: controller.signal
            });
            setLeads(res.data?.data?.leads || []);
            setPagination(res.data?.data?.pagination || { total: 0, page: 1, limit, totalPages: 1 });
        } catch (err) {
            if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
            showToast("Failed to load leads", "error");
        } finally {
            if (abortRef.current === controller) setLoading(false);
        }
    }, [search, industry, source, status, page, limit, showToast]);

    useEffect(() => {
        const t = setTimeout(fetchLeads, 250);
        return () => clearTimeout(t);
    }, [fetchLeads]);

    const toggleLead = (id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const selectAllPage = () => {
        const pageIds = leads.map((l) => l._id);
        setSelectedIds((prev) => Array.from(new Set([...prev, ...pageIds])));
    };

    const saveAndNavigate = async (targetPath) => {
        if (!campaignId) return;
        setSaving(true);
        try {
            await api.patch(`/campaigns/${campaignId}`, {
                leadIds: selectedIds,
                currentStep: 3
            });
            router.push(`${targetPath}?id=${campaignId}`);
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to save selected leads", "error");
        } finally {
            setSaving(false);
        }
    };

    const columns = [
        { key: "name", label: "Name", cellClassName: "font-medium text-slate-900" },
        { key: "email", label: "Email Address" },
        { key: "industry", label: "Industry", render: (l) => l.industry || "—" },
        { key: "source", label: "Source", cellClassName: "capitalize" },
        { key: "status", label: "Status", cellClassName: "capitalize" },
        {
            key: "use",
            label: "Use",
            headerClassName: "text-right",
            cellClassName: "text-right",
            render: (lead) => {
                const isSelected = selectedIds.includes(lead._id);
                return (
                    <button
                        type="button"
                        onClick={() => toggleLead(lead._id)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                            isSelected
                                ? "bg-blue-600 text-white"
                                : "border border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                    >
                        {isSelected ? "Selected ✓" : "Use"}
                    </button>
                );
            }
        }
    ];

    return (
        <div className="space-y-5">
            <CampaignStepper currentStep={3} campaignId={campaignId} />

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <h2 className="text-lg font-semibold text-slate-900">
                            Select Campaign Leads
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                            Total Selected ({selectedIds.length})
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setSelectedIds([])}
                            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                            Clear Selection
                        </button>
                        <button
                            type="button"
                            onClick={selectAllPage}
                            className="px-3 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 cursor-pointer"
                        >
                            Select All on Page
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search leads by name or email..."
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900"
                    />
                    <select
                        value={industry}
                        onChange={(e) => {
                            setIndustry(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900"
                    >
                        <option value="all">All Industries</option>
                        {INDUSTRIES.map((i) => (
                            <option key={i} value={i}>
                                {i}
                            </option>
                        ))}
                    </select>
                    <select
                        value={source}
                        onChange={(e) => {
                            setSource(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900"
                    >
                        <option value="all">All Sources</option>
                        {LEAD_SOURCES.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </select>
                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900"
                    >
                        <option value="all">All Statuses</option>
                        {LEAD_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={() => {
                            setStatus(status === "new" ? "all" : "new");
                            setPage(1);
                        }}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                            status === "new"
                                ? "bg-blue-600 text-white border-blue-600"
                                : "border-slate-300 text-slate-700 hover:bg-slate-50"
                        }`}
                    >
                        Fresh Leads Only
                    </button>
                </div>
            </div>

            <DataTable
                columns={columns}
                data={leads}
                loading={loading}
                pagination={pagination}
                onPageChange={setPage}
                onLimitChange={(newLimit) => {
                    setLimit(newLimit);
                    setPage(1);
                }}
                emptyMessage="No leads found."
            />

            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={() => saveAndNavigate("/campaign/create/email")}
                    className="px-4 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                    ← Previous
                </button>
                <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveAndNavigate("/campaign/create/accounts")}
                    className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
                >
                    {saving ? "Saving..." : "Next Step →"}
                </button>
            </div>
        </div>
    );
}
