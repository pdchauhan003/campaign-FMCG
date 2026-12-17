"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/api/api";
import { useToast } from "@/context/toastprovider";
import { CAMPAIGN_CATEGORIES, CAMPAIGN_STATUSES } from "@/utils/campaignconstants";

export default function CampaignList() {
    const router = useRouter();
    const { showToast } = useToast();

    const [campaigns, setCampaigns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({ totalCampaigns: 0, byStatus: {} });

    const [search, setSearch] = useState("");
    const [draftOnly, setDraftOnly] = useState(false);
    const [status, setStatus] = useState("all");
    const [category, setCategory] = useState("all");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(12);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, totalPages: 1 });
    const [openMenuId, setOpenMenuId] = useState(null);

    const abortRef = useRef(null);

    const fetchCampaigns = useCallback(async () => {
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setLoading(true);
        try {
            const res = await api.get("/campaigns", {
                params: {
                    search,
                    draftOnly: String(draftOnly),
                    status,
                    category,
                    page,
                    limit
                },
                signal: controller.signal
            });
            const data = res.data?.data;
            setCampaigns(data?.campaigns || []);
            setPagination(data?.pagination || { total: 0, page: 1, limit, totalPages: 1 });
            setStats(data?.stats || { totalCampaigns: 0, byStatus: {} });
        } catch (err) {
            if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
            showToast(err.response?.data?.message || "Failed to load campaigns", "error");
        } finally {
            if (abortRef.current === controller) setLoading(false);
        }
    }, [search, draftOnly, status, category, page, limit, showToast]);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchCampaigns();
        }, 250);
        return () => {
            clearTimeout(timer);
            if (abortRef.current) abortRef.current.abort();
        };
    }, [fetchCampaigns]);

    const handleStatusChange = async (id, nextStatus) => {
        setOpenMenuId(null);
        try {
            await api.patch(`/campaigns/${id}/status`, { status: nextStatus });
            showToast(`Campaign updated to ${nextStatus}`, "success");
            fetchCampaigns();
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to update campaign", "error");
        }
    };

    const handleDelete = async (id) => {
        setOpenMenuId(null);
        try {
            await api.delete(`/campaigns/${id}`);
            showToast("Campaign deleted", "success");
            fetchCampaigns();
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to delete campaign", "error");
        }
    };

    const { byStatus } = stats;

    return (
        <div className="space-y-5">
            {/* 7 Status Cards */}
            <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                {[
                    { label: "Total Campaigns", sub: "All campaigns", val: stats.totalCampaigns, accent: false },
                    { label: "Draft", sub: "Unpublished drafts", val: byStatus?.draft || 0, accent: false },
                    { label: "Scheduled", sub: "Queued to send", val: byStatus?.scheduled || 0, accent: false },
                    { label: "Running", sub: "Actively sending", val: byStatus?.running || 0, accent: true },
                    { label: "Paused", sub: "Temporarily paused", val: byStatus?.paused || 0, accent: false },
                    { label: "Stopped", sub: "Manually stopped", val: byStatus?.stopped || 0, accent: false },
                    { label: "Completed", sub: "Finished campaigns", val: byStatus?.completed || 0, accent: false }
                ].map((card) => (
                    <div
                        key={card.label}
                        className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-xs"
                    >
                        <p className="text-xs text-slate-500 truncate">{card.label}</p>
                        <p
                            className={`text-xl font-semibold mt-1 ${
                                card.accent ? "text-blue-600" : "text-slate-900"
                            }`}
                        >
                            {card.val}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">{card.sub}</p>
                    </div>
                ))}
            </section>

            {/* Toolbar */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-slate-900">Campaigns</h2>
                        <div className="inline-flex p-1 rounded-full bg-slate-100 border border-slate-200 ml-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setDraftOnly(false);
                                    setPage(1);
                                }}
                                className={`px-3 py-1 text-xs font-medium rounded-full transition-all cursor-pointer ${
                                    !draftOnly ? "bg-blue-600 text-white" : "text-slate-600"
                                }`}
                            >
                                All campaigns
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setDraftOnly(true);
                                    setPage(1);
                                }}
                                className={`px-3 py-1 text-xs font-medium rounded-full transition-all cursor-pointer ${
                                    draftOnly ? "bg-blue-600 text-white" : "text-slate-600"
                                }`}
                            >
                                Draft campaigns
                            </button>
                        </div>
                    </div>

                    <Link
                        href="/campaign/create"
                        className="px-4 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-[0.98] transition-all"
                    >
                        + Create Campaign
                    </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search campaigns, tags, desc..."
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                    />

                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(1);
                        }}
                        disabled={draftOnly}
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900 disabled:bg-slate-50"
                    >
                        <option value="all">All Status</option>
                        {CAMPAIGN_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>
                                {s.label}
                            </option>
                        ))}
                    </select>

                    <select
                        value={category}
                        onChange={(e) => {
                            setCategory(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900"
                    >
                        <option value="all">All Category</option>
                        {CAMPAIGN_CATEGORIES.map((c) => (
                            <option key={c.value} value={c.value}>
                                {c.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Campaign Cards Grid */}
            <div
                className={`transition-opacity duration-200 ${
                    loading && campaigns.length > 0 ? "opacity-60" : "opacity-100"
                }`}
            >
                {loading && campaigns.length === 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {Array.from({ length: 3 }).map((_, idx) => (
                            <div
                                key={idx}
                                className="h-44 bg-white border border-slate-200 rounded-xl p-5 animate-pulse"
                            />
                        ))}
                    </div>
                ) : campaigns.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                        No campaigns found. Click <strong>+ Create Campaign</strong> to get started.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {campaigns.map((c) => {
                            const total = c.recipientCount || c.stats?.totalLeads || 0;
                            const sent = c.stats?.sentCount || 0;
                            const pct = total > 0 ? Math.min(100, Math.round((sent / total) * 100)) : 0;
                            const followUpTotal = c.followUpTemplates?.length || 0;

                            return (
                                <div
                                    key={c._id}
                                    className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-blue-200 transition-all flex flex-col justify-between space-y-4 relative"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <h3 className="text-base font-semibold text-slate-900 truncate">
                                                {c.name}
                                            </h3>
                                            <p className="text-xs text-slate-500 truncate mt-0.5">
                                                {c.description || `${c.category} campaign`}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 capitalize">
                                                {c.status}
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setOpenMenuId(openMenuId === c._id ? null : c._id)
                                                }
                                                className="px-2 py-0.5 border border-slate-200 rounded-lg text-sm hover:bg-slate-100 cursor-pointer"
                                            >
                                                ⋮
                                            </button>
                                        </div>
                                    </div>

                                    {openMenuId === c._id && (
                                        <div className="absolute right-5 top-12 z-20 w-44 bg-white border border-slate-200 rounded-lg shadow-md py-1 animate-dropdown-in">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setOpenMenuId(null);
                                                    router.push(`/campaign/create/preview?id=${c._id}`);
                                                }}
                                                className="block w-full text-left px-3 py-1.5 text-xs text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                                            >
                                                Preview Campaign
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setOpenMenuId(null);
                                                    router.push(`/campaign/create?id=${c._id}`);
                                                }}
                                                className="block w-full text-left px-3 py-1.5 text-xs text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                                            >
                                                Edit Campaign
                                            </button>
                                            {c.status === "running" ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleStatusChange(c._id, "paused")}
                                                    className="block w-full text-left px-3 py-1.5 text-xs text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                                                >
                                                    Pause Campaign
                                                </button>
                                            ) : c.status !== "completed" ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleStatusChange(c._id, "running")}
                                                    className="block w-full text-left px-3 py-1.5 text-xs text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                                                >
                                                    Activate Campaign
                                                </button>
                                            ) : null}
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(c._id)}
                                                className="block w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    )}

                                    <div className="flex flex-wrap gap-1.5">
                                        <span className="px-2 py-0.5 rounded-md text-[11px] bg-slate-100 text-slate-700 capitalize">
                                            {c.category}
                                        </span>
                                        {c.tags?.map((tag, i) => (
                                            <span
                                                key={i}
                                                className="px-2 py-0.5 rounded-md text-[11px] bg-blue-50 text-blue-700"
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>

                                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-xs">
                                        <div>
                                            <p className="text-slate-400">Sent</p>
                                            <p className="font-semibold text-slate-800">{sent}</p>
                                        </div>
                                        <div>
                                            <p className="text-slate-400">Replied</p>
                                            <p className="font-semibold text-slate-800">
                                                {c.stats?.repliedCount || 0}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-slate-400">Follow-ups</p>
                                            <p className="font-semibold text-slate-800">
                                                0/{followUpTotal}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-slate-400">Failed</p>
                                            <p className="font-semibold text-slate-800">
                                                {c.stats?.failedCount || 0}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-slate-400">Retrying</p>
                                            <p className="font-semibold text-slate-800">
                                                {c.stats?.retryingCount || 0}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-slate-400">Completed</p>
                                            <p className="font-semibold text-blue-600">{pct}%</p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Pagination */}
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                    <span>Cards per page:</span>
                    <select
                        value={limit}
                        onChange={(e) => {
                            setLimit(Number(e.target.value));
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-2 py-1 text-sm bg-white text-slate-900"
                    >
                        <option value={6}>6</option>
                        <option value={12}>12</option>
                        <option value={24}>24</option>
                        <option value={48}>48</option>
                    </select>
                    <span className="text-xs text-slate-500">Total: {pagination.total}</span>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        disabled={pagination.page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1 border border-slate-300 rounded-lg bg-white text-slate-700 disabled:opacity-50 cursor-pointer"
                    >
                        Previous
                    </button>
                    <span className="text-xs">
                        Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <button
                        type="button"
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => setPage((p) => p + 1)}
                        className="px-3 py-1 border border-slate-300 rounded-lg bg-white text-slate-700 disabled:opacity-50 cursor-pointer"
                    >
                        Next
                    </button>
                </div>
            </div>
        </div>
    );
}
