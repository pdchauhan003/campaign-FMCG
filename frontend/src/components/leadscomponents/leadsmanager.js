"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useToast } from "@/context/toastprovider";
import { useDeleteLead, useLeads, useUpdateLead } from "@/queries/useLeads";
import { useFiltersStore } from "@/store/useFiltersStore";
import { exportLeadsToCsv } from "@/handlers/csvHandlers";
import useDebounce from "@/hooks/useDebounce";
import withAuthGuard from "@/hoc/withAuthGuard";
import DataTable from "@/components/common/datatable";
import AnimatedSelect from "@/components/common/animatedselect";
import { SkeletonBlock } from "@/components/common/skeletons";
import {
    INDUSTRIES,
    LEAD_SOURCES,
    LEAD_STATUSES,
    DATE_RANGES
} from "@/utils/leadconstants";

function LeadsManager() {
    const { showToast } = useToast();

    const { search, industry, source, status, dateRange, page, limit } = useFiltersStore(
        (state) => state.leads
    );
    const setLeadsFilter = useFiltersStore((state) => state.setLeadsFilter);
    const setSearch = useCallback((val) => setLeadsFilter({ search: val }), [setLeadsFilter]);
    const setIndustry = useCallback((val) => setLeadsFilter({ industry: val }), [setLeadsFilter]);
    const setSource = useCallback((val) => setLeadsFilter({ source: val }), [setLeadsFilter]);
    const setStatus = useCallback((val) => setLeadsFilter({ status: val }), [setLeadsFilter]);
    const setDateRange = useCallback((val) => setLeadsFilter({ dateRange: val }), [setLeadsFilter]);
    const setPage = useCallback((val) => setLeadsFilter({ page: val }), [setLeadsFilter]);
    const setLimit = useCallback((val) => setLeadsFilter({ limit: val }), [setLeadsFilter]);

    const debouncedSearch = useDebounce(search.trim(), 450);

    const [openMenu, setOpenMenu] = useState(null);
    const [detailLead, setDetailLead] = useState(null);
    const [isClosingModal, setIsClosingModal] = useState(false);

    const queryParams = useMemo(
        () => ({
            search: debouncedSearch,
            industry,
            source,
            status,
            dateRange,
            page,
            limit
        }),
        [debouncedSearch, industry, source, status, dateRange, page, limit]
    );

    const {
        data,
        isLoading: loading,
        isError,
        error
    } = useLeads(queryParams);

    const leads = data?.leads || [];
    const pagination = data?.pagination || { total: 0, page: 1, limit, totalPages: 1 };
    const stats = data?.stats || { totalLeads: 0, byStatus: {}, bySource: {} };

    useEffect(() => {
        if (isError) {
            showToast(error?.response?.data?.message || "Failed to load leads", "error");
        }
    }, [isError, error, showToast]);

    const updateLeadMutation = useUpdateLead();
    const deleteLeadMutation = useDeleteLead();

    const handleInlineUpdate = useCallback(
        async (id, patch) => {
            try {
                await updateLeadMutation.mutateAsync({ id, patch });
                showToast("Lead updated", "success");
            } catch (err) {
                showToast(err.response?.data?.message || "Failed to update lead", "error");
            }
        },
        [updateLeadMutation, showToast]
    );

    const handleArchive = useCallback(
        async (id) => {
            setOpenMenu(null);
            try {
                await deleteLeadMutation.mutateAsync(id);
                showToast("Lead archived", "success");
            } catch (err) {
                showToast(err.response?.data?.message || "Failed to archive lead", "error");
            }
        },
        [deleteLeadMutation, showToast]
    );

    const handleExportCsv = useCallback(() => {
        exportLeadsToCsv(leads, showToast);
    }, [leads, showToast]);

    const closeModal = () => {
        setIsClosingModal(true);
        setTimeout(() => {
            setDetailLead(null);
            setIsClosingModal(false);
        }, 230);
    };

    const columns = [
        {
            key: "number",
            label: "#",
            headerClassName: "w-12",
            cellClassName: "text-slate-500",
            render: (_, idx) => (pagination.page - 1) * pagination.limit + idx + 1
        },
        {
            key: "name",
            label: "Name",
            render: (lead) => (
                <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold flex items-center justify-center uppercase shrink-0">
                        {lead.name?.[0] || "L"}
                    </span>
                    <span className="font-medium text-slate-900 truncate max-w-[140px]">
                        {lead.name}
                    </span>
                </div>
            )
        },
        { key: "email", label: "Email Address" },
        {
            key: "company",
            label: "Company",
            render: (lead) => lead.company || "—"
        },
        {
            key: "country",
            label: "Country",
            render: (lead) => lead.country || "—"
        },
        {
            key: "industry",
            label: "Industry",
            render: (lead) => lead.industry || "—"
        },
        {
            key: "source",
            label: "Source",
            stopPropagation: true,
            render: (lead) => (
                <select
                    value={lead.source}
                    onChange={(e) => handleInlineUpdate(lead._id, { source: e.target.value })}
                    className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                    {LEAD_SOURCES.map((s) => (
                        <option key={s.value} value={s.value}>
                            {s.label}
                        </option>
                    ))}
                </select>
            )
        },
        {
            key: "status",
            label: "Status",
            stopPropagation: true,
            render: (lead) => (
                <select
                    value={lead.status}
                    onChange={(e) => handleInlineUpdate(lead._id, { status: e.target.value })}
                    className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white text-slate-800 focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                    {LEAD_STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                            {s.label}
                        </option>
                    ))}
                </select>
            )
        },
        {
            key: "tags",
            label: "Tags",
            render: (lead) =>
                lead.tags?.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                        {lead.tags.map((t, i) => (
                            <span
                                key={i}
                                className="px-2 py-0.5 rounded-full text-[11px] bg-blue-50 text-blue-700"
                            >
                                {t}
                            </span>
                        ))}
                    </div>
                ) : (
                    "—"
                )
        },
        {
            key: "actions",
            label: "Action",
            headerClassName: "text-right w-16",
            cellClassName: "text-right relative",
            stopPropagation: true,
            render: (lead) => (
                <button
                    type="button"
                    aria-label="Lead actions"
                    onClick={(e) => {
                        if (openMenu?.lead?._id === lead._id) {
                            setOpenMenu(null);
                            return;
                        }
                        const rect = e.currentTarget.getBoundingClientRect();
                        const openUp = window.innerHeight - rect.bottom < 140;
                        setOpenMenu({
                            lead,
                            top: openUp ? rect.top - 6 : rect.bottom + 6,
                            right: Math.max(12, window.innerWidth - rect.right),
                            openUp
                        });
                    }}
                    className="px-2.5 py-1 text-base leading-none border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                >
                    ⋮
                </button>
            )
        }
    ];

    const { byStatus, bySource } = stats;

    return (
        <div className="space-y-5">
            {/* 5 Status Cards */}
            <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-4 pro-card">
                    <p className="text-xs text-slate-500">Total Leads</p>
                    {loading && leads.length === 0 ? (
                        <SkeletonBlock className="h-7 w-14 mt-1.5 rounded" />
                    ) : (
                        <p className="text-2xl font-semibold text-slate-900 mt-1">{stats.totalLeads}</p>
                    )}
                    <p className="text-xs text-slate-400 mt-0.5">All contacts</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 pro-card">
                    <p className="text-xs text-slate-500">New Leads</p>
                    {loading && leads.length === 0 ? (
                        <SkeletonBlock className="h-7 w-14 mt-1.5 rounded" />
                    ) : (
                        <p className="text-2xl font-semibold text-blue-600 mt-1">{byStatus?.new || 0}</p>
                    )}
                    <p className="text-xs text-slate-400 mt-0.5">Fresh prospects</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 pro-card">
                    <p className="text-xs text-slate-500">Contacted</p>
                    {loading && leads.length === 0 ? (
                        <SkeletonBlock className="h-7 w-14 mt-1.5 rounded" />
                    ) : (
                        <p className="text-2xl font-semibold text-slate-900 mt-1">{byStatus?.contacted || 0}</p>
                    )}
                    <p className="text-xs text-slate-400 mt-0.5">Emails sent</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 pro-card">
                    <p className="text-xs text-slate-500">Qualified</p>
                    {loading && leads.length === 0 ? (
                        <SkeletonBlock className="h-7 w-14 mt-1.5 rounded" />
                    ) : (
                        <p className="text-2xl font-semibold text-slate-900 mt-1">{byStatus?.qualified || 0}</p>
                    )}
                    <p className="text-xs text-slate-400 mt-0.5">High intent</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 pro-card col-span-2 sm:col-span-1">
                    <p className="text-xs text-slate-500">Proposal</p>
                    {loading && leads.length === 0 ? (
                        <SkeletonBlock className="h-7 w-14 mt-1.5 rounded" />
                    ) : (
                        <p className="text-2xl font-semibold text-slate-900 mt-1">{byStatus?.proposal || 0}</p>
                    )}
                    <p className="text-xs text-slate-400 mt-0.5">Proposals sent</p>
                </div>
            </section>

            {/* Source Breakdown Pills */}
            <div className="flex flex-wrap gap-2">
                {LEAD_SOURCES.map((s) => (
                    <button
                        key={s.value}
                        type="button"
                        onClick={() => {
                            setSource(source === s.value ? "all" : s.value);
                            setPage(1);
                        }}
                        className={`px-3 py-1 rounded-full text-xs border transition-all cursor-pointer ${
                            source === s.value
                                ? "bg-blue-600 text-white border-blue-600"
                                : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                        }`}
                    >
                        {s.label}: <strong>{bySource?.[s.value] || 0}</strong>
                    </button>
                ))}
            </div>

            {/* Header & Filters */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold text-slate-900">Leads</h2>
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href="/leads/import"
                            className="px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                            Import Leads
                        </Link>
                        <button
                            type="button"
                            onClick={handleExportCsv}
                            className="px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                            Export Leads
                        </button>
                        <Link
                            href="/leads/addlead"
                            className="px-3.5 py-1.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-[0.98] transition-all"
                        >
                            + Add New Lead
                        </Link>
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
                        placeholder="Search leads, emails..."
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                    />

                    <AnimatedSelect
                        value={industry}
                        onChange={(e) => {
                            setIndustry(e.target.value);
                            setPage(1);
                        }}
                        options={[{ value: "all", label: "All Industries" }, ...INDUSTRIES]}
                    />

                    <AnimatedSelect
                        value={source}
                        onChange={(e) => {
                            setSource(e.target.value);
                            setPage(1);
                        }}
                        options={[{ value: "all", label: "All Sources" }, ...LEAD_SOURCES]}
                    />

                    <AnimatedSelect
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(1);
                        }}
                        options={[{ value: "all", label: "All Statuses" }, ...LEAD_STATUSES]}
                    />

                    <AnimatedSelect
                        value={dateRange}
                        onChange={(e) => {
                            setDateRange(e.target.value);
                            setPage(1);
                        }}
                        options={DATE_RANGES}
                    />
                </div>
            </div>

            {/* Zero-Blink DataTable */}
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
                onRowClick={(lead) => {
                    setIsClosingModal(false);
                    setDetailLead(lead);
                }}
                emptyMessage="No leads found. Click + Add New Lead to create one."
            />

            {/* Row Action Portal Dropdown (never clipped by table overflow) */}
            {openMenu &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        onClick={() => setOpenMenu(null)}
                        className="fixed inset-0 z-40"
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            style={{
                                top: openMenu.top,
                                right: openMenu.right,
                                transform: openMenu.openUp ? "translateY(-100%)" : undefined
                            }}
                            className={`fixed z-50 w-40 bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-left animate-dropdown-in ${
                                openMenu.openUp ? "origin-bottom-right" : "origin-top-right"
                            }`}
                        >
                            <button
                                type="button"
                                onClick={() => {
                                    const targetLead = openMenu.lead;
                                    setOpenMenu(null);
                                    setIsClosingModal(false);
                                    setDetailLead(targetLead);
                                }}
                                className="block w-full text-left px-3 py-1.5 text-xs text-slate-800 hover:bg-slate-100 cursor-pointer"
                            >
                                View Details
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const targetId = openMenu.lead._id;
                                    setOpenMenu(null);
                                    handleInlineUpdate(targetId, { isValid: true });
                                }}
                                className="block w-full text-left px-3 py-1.5 text-xs text-slate-800 hover:bg-slate-100 cursor-pointer"
                            >
                                Mark as Valid
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const targetId = openMenu.lead._id;
                                    setOpenMenu(null);
                                    handleArchive(targetId);
                                }}
                                className="block w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                                Archive Lead
                            </button>
                        </div>
                    </div>,
                    document.body
                )}

            {/* Lead Details Portal Modal */}
            {detailLead &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        onClick={closeModal}
                        className={`fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-[2px] flex items-center justify-center p-4 ${
                            isClosingModal ? "animate-fade-out" : "animate-fade-in"
                        }`}
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className={`w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-xl p-6 space-y-4 ${
                                isClosingModal ? "animate-modal-out" : "animate-modal-in"
                            }`}
                        >
                            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                <div>
                                    <h3 className="text-base font-semibold text-slate-900">
                                        {detailLead.name}
                                    </h3>
                                    <p className="text-xs text-slate-500">{detailLead.email}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-3 py-1 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-3 text-xs text-slate-700">
                                <p><strong>Phone:</strong> {detailLead.phone || "—"}</p>
                                <p><strong>Company:</strong> {detailLead.company || "—"}</p>
                                <p><strong>Country:</strong> {detailLead.country || "—"}</p>
                                <p><strong>Industry:</strong> {detailLead.industry || "—"}</p>
                                <p className="capitalize"><strong>Source:</strong> {detailLead.source?.replace("_", " ")}</p>
                                <p className="capitalize"><strong>Status:</strong> {detailLead.status}</p>
                            </div>

                            {detailLead.tags?.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {detailLead.tags.map((tag, i) => (
                                        <span
                                            key={i}
                                            className="px-2.5 py-0.5 rounded-full text-xs bg-blue-50 text-blue-700"
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}

                            {detailLead.description && (
                                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700">
                                    <p className="font-medium text-slate-900 mb-1">Notes</p>
                                    <p>{detailLead.description}</p>
                                </div>
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}

export default withAuthGuard(LeadsManager);
