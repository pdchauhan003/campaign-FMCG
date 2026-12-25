"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { useToast } from "@/context/toastprovider";
import { useDeleteLead, useInfiniteLeads, useUpdateLead } from "@/queries/useLeads";
import { useFiltersStore } from "@/store/useFiltersStore";
import { exportLeadsToCsv } from "@/handlers/csvHandlers";
import useDebounce from "@/hooks/useDebounce";
import withAuthGuard from "@/hoc/withAuthGuard";
import DataTable from "@/components/common/datatable";
import AnimatedSelect from "@/components/common/animatedselect";
import { SkeletonBlock } from "@/components/common/skeletons";
import ActionMenu from "@/components/common/actionmenu";
import SearchInput from "@/components/common/searchinput";
import ConfirmDialog from "@/components/common/confirmdialog";
import Modal from "@/components/common/modal";
import {
    INDUSTRIES,
    LEAD_SOURCES,
    LEAD_STATUSES,
    DATE_RANGES
} from "@/utils/leadconstants";

function LeadsManager() {
    const { showToast } = useToast();

    const { search, industry, source, status, dateRange } = useFiltersStore(
        (state) => state.leads
    );
    const setLeadsFilter = useFiltersStore((state) => state.setLeadsFilter);
    const setSearch = useCallback((val) => setLeadsFilter({ search: val }), [setLeadsFilter]);
    const setIndustry = useCallback((val) => setLeadsFilter({ industry: val }), [setLeadsFilter]);
    const setSource = useCallback((val) => setLeadsFilter({ source: val }), [setLeadsFilter]);
    const setStatus = useCallback((val) => setLeadsFilter({ status: val }), [setLeadsFilter]);
    const setDateRange = useCallback((val) => setLeadsFilter({ dateRange: val }), [setLeadsFilter]);
    const setPage = useCallback((val) => setLeadsFilter({ page: val }), [setLeadsFilter]);

    const debouncedSearch = useDebounce(search.trim(), 450);

    const [detailLead, setDetailLead] = useState(null);
    const [isClosingModal, setIsClosingModal] = useState(false);
    const [confirmArchiveLead, setConfirmArchiveLead] = useState(null);
    const loadMoreRef = useRef(null);

    const queryParams = useMemo(
        () => ({
            search: debouncedSearch,
            industry,
            source,
            status,
            dateRange
        }),
        [debouncedSearch, industry, source, status, dateRange]
    );

    const {
        data,
        isLoading: loading,
        isFetchingNextPage,
        hasNextPage,
        fetchNextPage,
        isError,
        error
    } = useInfiniteLeads(queryParams, 10);

    const leads = useMemo(
        () => (data?.pages || []).flatMap((p) => p.leads || []),
        [data?.pages]
    );
    const totalMatching = data?.pages?.[0]?.pagination?.total ?? leads.length;
    const stats = data?.pages?.[0]?.stats || { totalLeads: 0, byStatus: {}, bySource: {} };

    const handleLoadMore = useCallback(() => {
        if (hasNextPage && !isFetchingNextPage) {
            fetchNextPage();
        }
    }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

    useEffect(() => {
        const el = loadMoreRef.current;
        if (!el || !hasNextPage || isFetchingNextPage) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    handleLoadMore();
                }
            },
            { rootMargin: "200px" }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [hasNextPage, isFetchingNextPage, handleLoadMore]);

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

    const handleConfirmArchive = useCallback(async () => {
        if (!confirmArchiveLead) return;
        try {
            await deleteLeadMutation.mutateAsync(confirmArchiveLead._id);
            showToast("Lead archived", "success");
            setConfirmArchiveLead(null);
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to archive lead", "error");
        }
    }, [confirmArchiveLead, deleteLeadMutation, showToast]);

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
            render: (_, idx) => idx + 1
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
                <ActionMenu
                    ariaLabel="Lead actions"
                    items={[
                        {
                            key: "details",
                            label: "View Details",
                            onClick: () => {
                                setIsClosingModal(false);
                                setDetailLead(lead);
                            }
                        },
                        {
                            key: "valid",
                            label: "Mark as Valid",
                            onClick: () => handleInlineUpdate(lead._id, { isValid: true })
                        },
                        {
                            key: "archive",
                            label: "Archive Lead",
                            danger: true,
                            onClick: () => setConfirmArchiveLead(lead)
                        }
                    ]}
                />
            )
        }
    ];

    const { byStatus } = stats;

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
                    <SearchInput
                        value={search}
                        onChange={(val) => {
                            setSearch(val);
                            setPage(1);
                        }}
                        placeholder="Search leads, emails..."
                        className="w-full"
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

            {/* Cursor-Paginated Infinite Scroll DataTable */}
            <DataTable
                columns={columns}
                data={leads}
                loading={loading}
                pagination={null}
                onEndReached={handleLoadMore}
                onRowClick={(lead) => {
                    setIsClosingModal(false);
                    setDetailLead(lead);
                }}
                emptyMessage="No leads found. Click + Add New Lead to create one."
            />

            {/* Infinite Scroll Sentinel (no Load More button) */}
            <div ref={loadMoreRef} className="py-2 flex flex-col items-center justify-center">
                {isFetchingNextPage ? (
                    <div className="w-full bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
                        <SkeletonBlock className="h-3.5 w-3/4 rounded" />
                        <SkeletonBlock className="h-3.5 w-1/2 rounded" />
                    </div>
                ) : !hasNextPage && leads.length > 0 ? (
                    <p className="text-xs text-slate-400">
                        Showing all {leads.length} of {totalMatching} lead(s)
                    </p>
                ) : null}
            </div>

            <Modal
                open={Boolean(detailLead)}
                isClosing={isClosingModal}
                title={detailLead?.name || ""}
                subtitle={detailLead?.email}
                onClose={closeModal}
                maxWidthClass="max-w-lg"
            >
                {detailLead && (
                    <div className="p-6 space-y-4">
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
                )}
            </Modal>

            <ConfirmDialog
                open={Boolean(confirmArchiveLead)}
                title="Archive Lead"
                message={`Are you sure you want to archive "${confirmArchiveLead?.email || ""}"?`}
                confirmLabel="Archive"
                loading={deleteLeadMutation.isPending}
                onConfirm={handleConfirmArchive}
                onCancel={() => setConfirmArchiveLead(null)}
            />
        </div>
    );
}

export default withAuthGuard(LeadsManager);
