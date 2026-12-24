"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import { useAccounts } from "@/queries/useAccounts";
import { useCampaign, useUpdateCampaign } from "@/queries/useCampaigns";
import { useCampaignDraftStore } from "@/store/useCampaignDraftStore";
import { isFieldEditable } from "@/utils/campaignPermissions";
import CampaignStepper from "@/components/campaigncomponents/campaignstepper";
import useDebounce from "@/hooks/useDebounce";
import DataTable from "@/components/common/datatable";
import SearchInput from "@/components/common/searchinput";
import Tooltip from "@/components/common/tooltip";

export default function CampaignAccountStep() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const campaignId = searchParams.get("id");
    const { showToast } = useToast();

    const selectedIds = useCampaignDraftStore((state) => state.selectedAccountIds);
    const syncDraftFromCampaign = useCampaignDraftStore((state) => state.syncDraftFromCampaign);
    const toggleDraftAccountId = useCampaignDraftStore((state) => state.toggleDraftAccountId);
    const setSelectedAccountIds = useCampaignDraftStore((state) => state.setSelectedAccountIds);
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search.trim(), 450);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);

    const { data: campaign } = useCampaign(campaignId);
    useEffect(() => {
        if (campaign) {
            syncDraftFromCampaign(campaign);
        }
    }, [campaign, syncDraftFromCampaign]);

    const { data, isLoading: loading, isError } = useAccounts("/warmupaccount", {
        search: debouncedSearch,
        category: "all",
        page,
        limit
    });

    const accounts = data?.accounts || [];
    const pagination = data?.pagination || { total: 0, page: 1, limit, totalPages: 1 };

    useEffect(() => {
        if (isError) {
            showToast("Failed to load sender accounts", "error");
        }
    }, [isError, showToast]);

    const updateCampaignMutation = useUpdateCampaign(campaignId);
    const saving = updateCampaignMutation.isPending;

    const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

    const toggleAccount = useCallback(
        (id) => {
            toggleDraftAccountId(id);
        },
        [toggleDraftAccountId]
    );

    const canEditAccounts = isFieldEditable(campaign?.status, "accounts");
    const totalLeads = campaign?.leadIds?.length || campaign?.recipientCount || 0;

    const saveAndNavigate = useCallback(
        async (targetPath) => {
            if (!campaignId) return;
            if (!canEditAccounts) {
                router.push(`${targetPath}?id=${campaignId}`);
                return;
            }
            if (selectedIds.length === 0) {
                showToast("Please select at least 1 sender account", "error");
                return;
            }
            if (totalLeads > 0 && selectedIds.length > totalLeads) {
                showToast("Cannot select more accounts than leads", "error");
                return;
            }
            try {
                await updateCampaignMutation.mutateAsync({
                    accountIds: selectedIds,
                    currentStep: 4
                });
                router.push(`${targetPath}?id=${campaignId}`);
            } catch (err) {
                showToast(err.response?.data?.message || "Failed to save selected accounts", "error");
            }
        },
        [campaignId, canEditAccounts, selectedIds, totalLeads, updateCampaignMutation, router, showToast]
    );

    const columns = useMemo(
        () => [
            {
                key: "name",
                label: "Display Name",
                render: (acc) => (
                    <div>
                        <p className="font-medium text-slate-900">{acc.name}</p>
                        <p className="text-xs text-slate-500">{acc.email}</p>
                    </div>
                )
            },
            { key: "category", label: "Provider", cellClassName: "uppercase text-xs font-medium" },
            {
                key: "healthScore",
                label: "Health",
                render: (acc) => (
                    <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            (acc.healthScore ?? 0) > 70
                                ? "bg-blue-50 text-blue-700"
                                : "bg-amber-50 text-amber-700"
                        }`}
                    >
                        {acc.healthScore ?? 0}%
                    </span>
                )
            },
            {
                key: "status",
                label: "Status",
                cellClassName: "capitalize",
                render: (acc) =>
                    (acc.healthScore ?? 0) >= 100 ? "Completed" : acc.activity || "Active"
            },
            {
                key: "dailyRemaining",
                label: "Daily Remaining Limit",
                render: (acc) => `${Math.max(0, (acc.dailyLimit || 50) - (acc.sentToday || 0))} / Day`
            },
            {
                key: "use",
                label: "Use",
                headerClassName: "text-right",
                cellClassName: "text-right",
                render: (acc) => {
                    const isSelected = selectedIdSet.has(acc._id);
                    const lowHealth = (acc.healthScore ?? 0) <= 70;
                    const limitReached = !isSelected && totalLeads > 0 && selectedIds.length >= totalLeads;
                    const disabled = !canEditAccounts || lowHealth || limitReached;
                    const reason = !canEditAccounts
                        ? "Locked for non-draft campaigns"
                        : lowHealth
                          ? "Health is less than 70%"
                          : limitReached
                            ? "Cannot select more accounts than leads"
                            : "";

                    return (
                        <Tooltip content={reason} side="left" disabled={!disabled}>
                            <button
                                type="button"
                                disabled={disabled}
                                onClick={() => toggleAccount(acc._id)}
                                className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${
                                    disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                                } ${
                                    isSelected
                                        ? "bg-blue-600 text-white"
                                        : "border border-slate-300 text-slate-700 hover:bg-slate-100"
                                }`}
                            >
                                {isSelected ? "Selected ✓" : "Use"}
                            </button>
                        </Tooltip>
                    );
                }
            }
        ],
        [selectedIdSet, toggleAccount, canEditAccounts, totalLeads, selectedIds.length]
    );

    return (
        <div className="space-y-5">
            <CampaignStepper currentStep={4} campaignId={campaignId} />

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <h2 className="text-lg font-semibold text-slate-900">
                        Select Campaign Accounts
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        Total Selected ({selectedIds.length})
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <SearchInput
                        value={search}
                        onChange={(val) => {
                            setSearch(val);
                            setPage(1);
                        }}
                        placeholder="Search accounts by name or email..."
                        className="w-full sm:w-56"
                    />
                    <button
                        type="button"
                        disabled={!canEditAccounts}
                        onClick={() => setSelectedAccountIds([])}
                        className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                        Clear Selection
                    </button>
                    <button
                        type="button"
                        disabled={!canEditAccounts}
                        onClick={() => {
                            const eligible = accounts
                                .filter((a) => (a.healthScore ?? 0) > 70)
                                .map((a) => a._id);
                            const merged = Array.from(new Set([...selectedIds, ...eligible]));
                            setSelectedAccountIds(
                                totalLeads > 0 ? merged.slice(0, totalLeads) : merged
                            );
                        }}
                        className="px-3 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 disabled:opacity-50 cursor-pointer"
                    >
                        Select Eligible
                    </button>
                </div>
            </div>

            <DataTable
                columns={columns}
                data={accounts}
                loading={loading}
                pagination={pagination}
                onPageChange={setPage}
                onLimitChange={(newLimit) => {
                    setLimit(newLimit);
                    setPage(1);
                }}
                emptyMessage="No sender accounts found. Add one in Warm-up Account first."
            />

            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={() => saveAndNavigate("/campaign/create/leads")}
                    className="px-4 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                    ← Previous
                </button>
                <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveAndNavigate("/campaign/create/distribution")}
                    className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
                >
                    {saving ? "Saving..." : "Next Step →"}
                </button>
            </div>
        </div>
    );
}
