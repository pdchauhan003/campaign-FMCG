"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import { useCampaign, useUpdateCampaign } from "@/queries/useCampaigns";
import { buildInitialAllocations, distributeLeadsEqually } from "@/handlers/campaignHandlers";
import CampaignStepper from "@/components/campaigncomponents/campaignstepper";
import { FormCardSkeleton } from "@/components/common/skeletons";

export default function CampaignDistributionStep() {
    const searchParams = useSearchParams();
    const campaignId = searchParams.get("id");
    const { showToast } = useToast();
    const { data: campaign, isLoading, isError } = useCampaign(campaignId);

    useEffect(() => {
        if (isError) {
            showToast("Failed to load distribution settings", "error");
        }
    }, [isError, showToast]);

    if (campaignId && isLoading && !campaign) {
        return (
            <div className="space-y-5">
                <CampaignStepper currentStep={5} campaignId={campaignId} />
                <FormCardSkeleton />
            </div>
        );
    }

    return (
        <CampaignDistributionForm
            key={campaign?._id || campaignId || "new"}
            campaignId={campaignId}
            campaign={campaign}
        />
    );
}

function CampaignDistributionForm({ campaignId, campaign }) {
    const router = useRouter();
    const { showToast } = useToast();

    const accounts = campaign?.accountIds || [];
    const totalLeads = campaign?.leadIds?.length || campaign?.recipientCount || 0;
    const [distributionMode, setDistributionMode] = useState(
        campaign?.distributionMode || "round_robin"
    );
    const [allocations, setAllocations] = useState(() => buildInitialAllocations(campaign));

    const updateCampaignMutation = useUpdateCampaign(campaignId);
    const saving = updateCampaignMutation.isPending;

    const assignedTotal = useMemo(
        () => Object.values(allocations).reduce((sum, n) => sum + (Number(n) || 0), 0),
        [allocations]
    );
    const remaining = totalLeads - assignedTotal;

    const updateCount = useCallback((id, nextVal) => {
        const clean = Math.max(0, Number(nextVal) || 0);
        setAllocations((prev) => ({ ...prev, [id]: clean }));
    }, []);

    const saveAndNavigate = async (targetPath) => {
        if (!campaignId) return;
        if (distributionMode === "manual" && remaining !== 0) {
            showToast("Please assign all leads before proceeding", "error");
            return;
        }

        try {
            await updateCampaignMutation.mutateAsync({
                distributionMode,
                manualDistribution: accounts.map((a) => ({
                    accountId: a._id,
                    leadCount: Number(allocations[a._id] || 0)
                })),
                currentStep: 5
            });
            router.push(`${targetPath}?id=${campaignId}`);
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to save distribution", "error");
        }
    };

    return (
        <div className="w-full space-y-5">
            <CampaignStepper currentStep={5} campaignId={campaignId} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">Lead Distribution</h2>
                        <p className="text-xs text-slate-500">
                            Choose Round-Robin or Manual Assignment per sender account.
                        </p>
                    </div>

                    <div className="inline-flex p-1 rounded-full bg-slate-100 border border-slate-200">
                        <button
                            type="button"
                            onClick={() => {
                                setDistributionMode("round_robin");
                                setAllocations(distributeLeadsEqually(accounts, totalLeads));
                            }}
                            className={`px-3 py-1 text-xs font-medium rounded-full cursor-pointer ${
                                distributionMode === "round_robin"
                                    ? "bg-blue-600 text-white"
                                    : "text-slate-600"
                            }`}
                        >
                            Round-Robin
                        </button>
                        <button
                            type="button"
                            onClick={() => setDistributionMode("manual")}
                            className={`px-3 py-1 text-xs font-medium rounded-full cursor-pointer ${
                                distributionMode === "manual"
                                    ? "bg-blue-600 text-white"
                                    : "text-slate-600"
                            }`}
                        >
                            Manual Assignment
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                        <p className="text-xs text-slate-500">TOTAL LEADS</p>
                        <p className="text-xl font-semibold text-slate-900">{totalLeads}</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                        <p className="text-xs text-slate-500">REMAINING TO ASSIGN</p>
                        <p
                            className={`text-xl font-semibold ${
                                remaining === 0 ? "text-blue-600" : "text-red-600"
                            }`}
                        >
                            {remaining}
                        </p>
                    </div>
                    <div className="flex items-center justify-end col-span-2 sm:col-span-1">
                        <button
                            type="button"
                            onClick={() => setAllocations(distributeLeadsEqually(accounts, totalLeads))}
                            className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                            Reset to Equal
                        </button>
                    </div>
                </div>

                {accounts.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        No sender accounts selected. Go back to Step 4 to select accounts.
                    </p>
                ) : (
                    <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                        {accounts.map((acc) => {
                            const count = allocations[acc._id] || 0;
                            const pct = totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0;

                            return (
                                <div
                                    key={acc._id}
                                    className="p-4 flex flex-wrap items-center justify-between gap-3"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 text-xs font-semibold flex items-center justify-center uppercase">
                                            {acc.name?.[0] || "A"}
                                        </span>
                                        <div>
                                            <p className="text-sm font-medium text-slate-900">
                                                {acc.name}
                                            </p>
                                            <p className="text-xs text-slate-500">{acc.email}</p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <span className="text-xs text-slate-500">
                                            {pct}% of total
                                        </span>

                                        {distributionMode === "manual" ? (
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => updateCount(acc._id, count - 1)}
                                                    className="w-7 h-7 border border-slate-300 rounded text-sm hover:bg-slate-100 cursor-pointer"
                                                >
                                                    -
                                                </button>
                                                <input
                                                    type="number"
                                                    min={0}
                                                    value={count}
                                                    onChange={(e) =>
                                                        updateCount(acc._id, e.target.value)
                                                    }
                                                    className="w-16 text-center border border-slate-300 rounded py-1 text-sm bg-white text-slate-900"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => updateCount(acc._id, count + 1)}
                                                    className="w-7 h-7 border border-slate-300 rounded text-sm hover:bg-slate-100 cursor-pointer"
                                                >
                                                    +
                                                </button>
                                            </div>
                                        ) : (
                                            <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                                                {count} leads (Auto)
                                            </span>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                    <button
                        type="button"
                        onClick={() => saveAndNavigate("/campaign/create/accounts")}
                        className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        ← Previous
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => saveAndNavigate("/campaign/create/scheduling")}
                        className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
                    >
                        {saving ? "Saving..." : "Next Step →"}
                    </button>
                </div>
                </div>

                <aside className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 h-fit">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <h3 className="text-sm font-semibold text-slate-900">Distribution Summary</h3>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                            Step 5 / 7
                        </span>
                    </div>
                    <div className="space-y-2.5 text-xs">
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                            <p className="text-slate-500">Mode</p>
                            <p className="font-semibold text-slate-900 capitalize mt-0.5">
                                {distributionMode.replace("_", "-")}
                            </p>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                            <p className="text-slate-500">Selected Senders</p>
                            <p className="font-semibold text-slate-900 mt-0.5">
                                {accounts.length} account(s)
                            </p>
                        </div>
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                            <p className="text-slate-500">Lead Assignment Status</p>
                            <p className={`font-semibold mt-0.5 ${remaining === 0 ? "text-blue-600" : "text-red-600"}`}>
                                {remaining === 0 ? "All leads assigned" : `${remaining} lead(s) remaining`}
                            </p>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
