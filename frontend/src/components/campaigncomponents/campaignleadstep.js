"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import { useCampaign, useUpdateCampaign } from "@/queries/useCampaigns";
import { useLeads } from "@/queries/useLeads";
import { useCampaignDraftStore } from "@/store/useCampaignDraftStore";
import { isFieldEditable } from "@/utils/campaignPermissions";
import CampaignStepper from "@/components/campaigncomponents/campaignstepper";
import useDebounce from "@/hooks/useDebounce";
import DataTable from "@/components/common/datatable";
import SearchInput from "@/components/common/searchinput";
import { INDUSTRIES, LEAD_SOURCES, LEAD_STATUSES } from "@/utils/leadconstants";

export default function CampaignLeadStep() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const campaignId = searchParams.get("id");
    const { showToast } = useToast();

    const selectedIds = useCampaignDraftStore((state) => state.selectedLeadIds);
    const syncDraftFromCampaign = useCampaignDraftStore((state) => state.syncDraftFromCampaign);
    const toggleDraftLeadId = useCampaignDraftStore((state) => state.toggleDraftLeadId);
    const addDraftLeadIds = useCampaignDraftStore((state) => state.addDraftLeadIds);
    const setSelectedLeadIds = useCampaignDraftStore((state) => state.setSelectedLeadIds);
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebounce(search.trim(), 450);
    const [industry, setIndustry] = useState("all");
    const [source, setSource] = useState("all");
    const [status, setStatus] = useState("all");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(20);

    const { data: campaign } = useCampaign(campaignId);
    useEffect(() => {
        if (campaign) {
            syncDraftFromCampaign(campaign);
        }
    }, [campaign, syncDraftFromCampaign]);

    const { data, isLoading: loading, isError } = useLeads({
        search: debouncedSearch,
        industry,
        source,
        status,
        page,
        limit
    });

    const leads = useMemo(() => data?.leads || [], [data?.leads]);
    const pagination = data?.pagination || { total: 0, page: 1, limit, totalPages: 1 };

    useEffect(() => {
        if (isError) {
            showToast("Failed to load leads", "error");
        }
    }, [isError, showToast]);

    const updateCampaignMutation = useUpdateCampaign(campaignId);
    const saving = updateCampaignMutation.isPending;

    const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);

    const toggleLead = useCallback(
        (id) => {
            toggleDraftLeadId(id);
        },
        [toggleDraftLeadId]
    );

    const selectAllPage = useCallback(() => {
        addDraftLeadIds(leads.map((l) => l._id));
    }, [addDraftLeadIds, leads]);

    const clearSelection = useCallback(() => {
        setSelectedLeadIds([]);
    }, [setSelectedLeadIds]);

    const canEditLeads = isFieldEditable(campaign?.status, "leads");

    const saveAndNavigate = useCallback(
        async (targetPath) => {
            if (!campaignId) return;
            if (!canEditLeads) {
                router.push(`${targetPath}?id=${campaignId}`);
                return;
            }
            if (selectedIds.length === 0) {
                showToast("Please select at least 1 lead", "error");
                return;
            }
            try {
                await updateCampaignMutation.mutateAsync({
                    leadIds: selectedIds,
                    currentStep: 3
                });
                router.push(`${targetPath}?id=${campaignId}`);
            } catch (err) {
                showToast(err.response?.data?.message || "Failed to save selected leads", "error");
            }
        },
        [campaignId, canEditLeads, selectedIds, updateCampaignMutation, router, showToast]
    );

    const columns = useMemo(
        () => [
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
                    const isSelected = selectedIdSet.has(lead._id);
                    return (
                        <button
                            type="button"
                            disabled={!canEditLeads}
                            onClick={() => toggleLead(lead._id)}
                            className={`px-3 py-1 rounded-lg text-xs font-medium transition-all disabled:opacity-50 ${
                                canEditLeads ? "cursor-pointer" : "cursor-not-allowed"
                            } ${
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
        ],
        [selectedIdSet, toggleLead, canEditLeads]
    );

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
                            onClick={clearSelection}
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
                    <SearchInput
                        value={search}
                        onChange={(val) => {
                            setSearch(val);
                            setPage(1);
                        }}
                        placeholder="Search leads by name or email..."
                        className="w-full"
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
