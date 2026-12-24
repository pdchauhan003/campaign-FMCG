"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import {
    useCampaigns,
    useCopyCampaign,
    useDeleteCampaign,
    useUpdateCampaignStatus
} from "@/queries/useCampaigns";
import { useFiltersStore } from "@/store/useFiltersStore";
import { getCampaignRowActions } from "@/utils/campaignPermissions";
import useDebounce from "@/hooks/useDebounce";
import withAuthGuard from "@/hoc/withAuthGuard";
import { CAMPAIGN_CATEGORIES, CAMPAIGN_STATUSES } from "@/utils/campaignconstants";
import AnimatedSelect from "@/components/common/animatedselect";
import { CampaignCardSkeleton, SkeletonBlock } from "@/components/common/skeletons";
import ActionMenu from "@/components/common/actionmenu";
import SearchInput from "@/components/common/searchinput";
import ConfirmDialog from "@/components/common/confirmdialog";
import AddMoreLeadsDialog from "@/components/campaigncomponents/addmoreleadsdialog";

function CampaignList() {
    const router = useRouter();
    const { showToast } = useToast();

    const { search, draftOnly, status, category, page, limit } = useFiltersStore(
        (state) => state.campaigns
    );
    const setCampaignsFilter = useFiltersStore((state) => state.setCampaignsFilter);
    const setSearch = useCallback((val) => setCampaignsFilter({ search: val }), [setCampaignsFilter]);
    const setDraftOnly = useCallback((val) => setCampaignsFilter({ draftOnly: val }), [setCampaignsFilter]);
    const setStatus = useCallback((val) => setCampaignsFilter({ status: val }), [setCampaignsFilter]);
    const setCategory = useCallback((val) => setCampaignsFilter({ category: val }), [setCampaignsFilter]);
    const setPage = useCallback((val) => setCampaignsFilter({ page: val }), [setCampaignsFilter]);
    const setLimit = useCallback((val) => setCampaignsFilter({ limit: val }), [setCampaignsFilter]);

    const debouncedSearch = useDebounce(search.trim(), 450);

    const [confirmDeleteCampaign, setConfirmDeleteCampaign] = useState(null);
    const [addMoreCampaign, setAddMoreCampaign] = useState(null);

    const queryParams = useMemo(
        () => ({
            search: debouncedSearch,
            draftOnly: String(draftOnly),
            status,
            category,
            page,
            limit
        }),
        [debouncedSearch, draftOnly, status, category, page, limit]
    );

    const {
        data,
        isLoading: loading,
        isError,
        error
    } = useCampaigns(queryParams);

    const campaigns = data?.campaigns || [];
    const pagination = data?.pagination || { total: 0, page: 1, limit, totalPages: 1 };
    const stats = data?.stats || { totalCampaigns: 0, byStatus: {} };

    useEffect(() => {
        if (isError) {
            showToast(error?.response?.data?.message || "Failed to load campaigns", "error");
        }
    }, [isError, error, showToast]);

    const statusMutation = useUpdateCampaignStatus();
    const deleteMutation = useDeleteCampaign();
    const copyMutation = useCopyCampaign();

    const handleCopy = useCallback(
        async (id) => {
            try {
                await copyMutation.mutateAsync(id);
                showToast("Campaign copied as draft", "success");
            } catch (err) {
                showToast(err.response?.data?.message || "Failed to copy campaign", "error");
            }
        },
        [copyMutation, showToast]
    );

    const handleStatusChange = useCallback(
        async (id, nextStatus) => {
            try {
                await statusMutation.mutateAsync({ id, status: nextStatus });
                showToast(`Campaign updated to ${nextStatus}`, "success");
            } catch (err) {
                showToast(err.response?.data?.message || "Failed to update campaign", "error");
            }
        },
        [statusMutation, showToast]
    );

    const handleConfirmDelete = useCallback(async () => {
        if (!confirmDeleteCampaign) return;
        try {
            await deleteMutation.mutateAsync(confirmDeleteCampaign._id);
            showToast("Campaign deleted", "success");
            setConfirmDeleteCampaign(null);
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to delete campaign", "error");
        }
    }, [confirmDeleteCampaign, deleteMutation, showToast]);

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
                        className="bg-white border border-slate-200 rounded-xl p-3.5 pro-card"
                    >
                        <p className="text-xs text-slate-500 truncate">{card.label}</p>
                        {loading && campaigns.length === 0 ? (
                            <SkeletonBlock className="h-6 w-12 mt-1.5 rounded" />
                        ) : (
                            <p
                                className={`text-xl font-semibold mt-1 ${
                                    card.accent ? "text-blue-600" : "text-slate-900"
                                }`}
                            >
                                {card.val}
                            </p>
                        )}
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
                    <SearchInput
                        value={search}
                        onChange={(val) => {
                            setSearch(val);
                            setPage(1);
                        }}
                        placeholder="Search campaigns, tags, desc..."
                        className="w-full"
                    />

                    <AnimatedSelect
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value);
                            setPage(1);
                        }}
                        disabled={draftOnly}
                        options={[{ value: "all", label: "All Status" }, ...CAMPAIGN_STATUSES]}
                    />

                    <AnimatedSelect
                        value={category}
                        onChange={(e) => {
                            setCategory(e.target.value);
                            setPage(1);
                        }}
                        options={[{ value: "all", label: "All Category" }, ...CAMPAIGN_CATEGORIES]}
                    />
                </div>
            </div>

            {/* Campaign Cards Grid */}
            <div
                className={`transition-opacity duration-200 ${
                    loading && campaigns.length > 0 ? "opacity-60" : "opacity-100"
                }`}
            >
                {loading && campaigns.length === 0 ? (
                    <CampaignCardSkeleton count={6} />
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
                                    className="bg-white border border-slate-200 rounded-xl p-5 pro-card flex flex-col justify-between space-y-4 relative"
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
                                            <ActionMenu
                                                ariaLabel="Campaign actions"
                                                buttonClassName="px-2 py-0.5 border border-slate-200 rounded-lg text-sm hover:bg-slate-100 cursor-pointer"
                                                items={getCampaignRowActions(c.status).map((actionKey) => {
                                                    switch (actionKey) {
                                                        case "preview":
                                                            return {
                                                                key: "preview",
                                                                label: "Preview Campaign",
                                                                onClick: () =>
                                                                    router.push(`/campaign/create/preview?id=${c._id}`)
                                                            };
                                                        case "activate":
                                                            return {
                                                                key: "activate",
                                                                label: "Activate Campaign",
                                                                onClick: () => handleStatusChange(c._id, "running")
                                                            };
                                                        case "edit":
                                                            return {
                                                                key: "edit",
                                                                label: "Edit Campaign",
                                                                onClick: () =>
                                                                    router.push(`/campaign/create?id=${c._id}`)
                                                            };
                                                        case "addLeads":
                                                            return {
                                                                key: "addLeads",
                                                                label: "Add More Leads",
                                                                onClick: () => setAddMoreCampaign(c)
                                                            };
                                                        case "moveToDraft":
                                                            return {
                                                                key: "moveToDraft",
                                                                label: "Move to Draft",
                                                                onClick: () => handleStatusChange(c._id, "draft")
                                                            };
                                                        case "pause":
                                                            return {
                                                                key: "pause",
                                                                label: "Pause Campaign",
                                                                onClick: () => handleStatusChange(c._id, "paused")
                                                            };
                                                        case "resume":
                                                            return {
                                                                key: "resume",
                                                                label: "Resume",
                                                                onClick: () => handleStatusChange(c._id, "running")
                                                            };
                                                        case "stop":
                                                            return {
                                                                key: "stop",
                                                                label: "Stop Campaign",
                                                                onClick: () => handleStatusChange(c._id, "stopped")
                                                            };
                                                        case "copy":
                                                            return {
                                                                key: "copy",
                                                                label: "Copy Campaign",
                                                                onClick: () => handleCopy(c._id)
                                                            };
                                                        case "analytics":
                                                            return {
                                                                key: "analytics",
                                                                label: "View Analytics",
                                                                onClick: () =>
                                                                    router.push(`/campaign/create/preview?id=${c._id}`)
                                                            };
                                                        case "delete":
                                                        default:
                                                            return {
                                                                key: "delete",
                                                                label: "Delete",
                                                                danger: true,
                                                                onClick: () => setConfirmDeleteCampaign(c)
                                                            };
                                                    }
                                                })}
                                            />
                                        </div>
                                    </div>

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
            <ConfirmDialog
                open={Boolean(confirmDeleteCampaign)}
                title="Delete Campaign"
                message={`Are you sure you want to delete "${confirmDeleteCampaign?.name || ""}"? This action cannot be undone.`}
                confirmLabel="Delete"
                loading={deleteMutation.isPending}
                onConfirm={handleConfirmDelete}
                onCancel={() => setConfirmDeleteCampaign(null)}
            />

            {addMoreCampaign && (
                <AddMoreLeadsDialog
                    campaign={addMoreCampaign}
                    onClose={() => setAddMoreCampaign(null)}
                />
            )}
        </div>
    );
}

export default withAuthGuard(CampaignList);
