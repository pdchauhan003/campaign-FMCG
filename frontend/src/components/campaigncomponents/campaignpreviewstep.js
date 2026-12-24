"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import { useCampaign, useLaunchCampaign } from "@/queries/useCampaigns";
import { useCampaignDraftStore } from "@/store/useCampaignDraftStore";
import { canLaunchCampaign } from "@/utils/campaignPermissions";
import CampaignStepper from "@/components/campaigncomponents/campaignstepper";
import { FormCardSkeleton, StatCardsSkeleton } from "@/components/common/skeletons";

export default function CampaignPreviewStep() {
    const router = useRouter();
    const resetCampaignDraft = useCampaignDraftStore((state) => state.resetCampaignDraft);
    const searchParams = useSearchParams();
    const campaignId = searchParams.get("id");
    const { showToast } = useToast();

    const { data: campaign = null, isLoading: loading, isError } = useCampaign(campaignId);
    const launchMutation = useLaunchCampaign(campaignId);
    const launching = launchMutation.isPending;

    useEffect(() => {
        if (isError) {
            showToast("Failed to load campaign preview", "error");
        }
    }, [isError, showToast]);

    const handleLaunch = async () => {
        if (!campaignId) return;
        try {
            await launchMutation.mutateAsync();
            resetCampaignDraft();
            showToast("Campaign launched successfully!", "success");
            router.push("/campaign");
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to launch campaign", "error");
        }
    };

    if (loading || !campaign) {
        return (
            <div className="space-y-5">
                <CampaignStepper currentStep={7} campaignId={campaignId} />
                <StatCardsSkeleton
                    count={4}
                    gridClass="grid grid-cols-2 sm:grid-cols-4 gap-4"
                />
                <FormCardSkeleton />
            </div>
        );
    }

    const totalLeads = campaign.leadIds?.length || campaign.recipientCount || 0;
    const totalSenders = campaign.accountIds?.length || 0;
    const dailyLimit = campaign.schedule?.maxDailyEmails || 30;
    const estDays = Math.max(1, Math.ceil(totalLeads / Math.max(1, dailyLimit)));

    return (
        <div className="space-y-5">
            <CampaignStepper currentStep={7} campaignId={campaignId} />

            {/* Top Bar */}
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <Link
                    href="/campaign"
                    className="text-sm font-medium text-blue-600 hover:underline"
                >
                    ← Back to Campaigns
                </Link>
                <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 capitalize">
                    Status: {campaign.status}
                </span>
            </div>

            {/* 4 Summary Metric Cards */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                    <p className="text-xs text-slate-500">Total Leads</p>
                    <p className="text-2xl font-semibold text-slate-900 mt-1">{totalLeads}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                    <p className="text-xs text-slate-500">Total Senders</p>
                    <p className="text-2xl font-semibold text-slate-900 mt-1">{totalSenders}</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                    <p className="text-xs text-slate-500">Daily Limit</p>
                    <p className="text-2xl font-semibold text-blue-600 mt-1">{dailyLimit} / day</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                    <p className="text-xs text-slate-500">Est. Duration</p>
                    <p className="text-2xl font-semibold text-slate-900 mt-1">~{estDays} day(s)</p>
                </div>
            </section>

            {/* Section 1: Campaign Details */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-sm font-semibold text-slate-900">CAMPAIGN DETAILS</h3>
                    <Link
                        href={`/campaign/create?id=${campaignId}`}
                        className="text-xs text-blue-600 hover:underline"
                    >
                        Edit
                    </Link>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-semibold text-slate-900">{campaign.name}</span>
                    <span className="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-700 capitalize">
                        {campaign.category}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-xs bg-blue-50 text-blue-700">
                        {campaign.campaignType === "with_follow_ups"
                            ? "Follow-up Sequence"
                            : "Initial Email"}
                    </span>
                </div>
                {campaign.description && (
                    <p className="text-xs text-slate-600">{campaign.description}</p>
                )}
            </section>

            {/* Section 2: Initial Email & Follow-ups */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                        EMAIL SEQUENCE ({1 + (campaign.followUpTemplates?.length || 0)} Emails)
                    </h3>
                    <Link
                        href={`/campaign/create/email?id=${campaignId}`}
                        className="text-xs text-blue-600 hover:underline"
                    >
                        Edit Template
                    </Link>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                    <p className="font-semibold text-slate-900">
                        Initial Subject: {campaign.initialEmail?.subject || "(Missing subject)"}
                    </p>
                    <p className="text-slate-600 whitespace-pre-wrap">
                        {campaign.initialEmail?.bodyHtml || "(Missing body)"}
                    </p>
                </div>
                {campaign.followUpTemplates?.length > 0 && (
                    <p className="text-xs text-slate-500">
                        + {campaign.followUpTemplates.length} Follow-up(s) configured
                    </p>
                )}
            </section>

            {/* Section 3: Sender Accounts & Distribution */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                        SENDER ACCOUNTS ({campaign.distributionMode === "manual" ? "Manual" : "Round-Robin"})
                    </h3>
                    <Link
                        href={`/campaign/create/distribution?id=${campaignId}`}
                        className="text-xs text-blue-600 hover:underline"
                    >
                        Edit Distribution
                    </Link>
                </div>
                <div className="divide-y divide-slate-200 text-xs">
                    {(campaign.accountIds || []).map((acc) => (
                        <div key={acc._id} className="py-2 flex items-center justify-between">
                            <div>
                                <span className="font-medium text-slate-900">{acc.name}</span>{" "}
                                <span className="text-slate-500">({acc.email})</span>
                            </div>
                            <span className="text-blue-700 font-medium">
                                Health: {acc.healthScore ?? 0}%
                            </span>
                        </div>
                    ))}
                </div>
            </section>

            {/* Section 4: Delivery Schedule */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <h3 className="text-sm font-semibold text-slate-900">DELIVERY SCHEDULE</h3>
                    <Link
                        href={`/campaign/create/scheduling?id=${campaignId}`}
                        className="text-xs text-blue-600 hover:underline"
                    >
                        Edit
                    </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                        <p className="text-slate-500">Mode</p>
                        <p className="font-semibold text-slate-900 capitalize mt-0.5">
                            {campaign.schedule?.mode || "instant"}
                        </p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                        <p className="text-slate-500">Timezone</p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                            {campaign.schedule?.timezone || "Asia/Kolkata"}
                        </p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                        <p className="text-slate-500">Daily Limit</p>
                        <p className="font-semibold text-slate-900 mt-0.5">
                            {dailyLimit} emails / day
                        </p>
                    </div>
                </div>
            </section>

            {/* Footer Launch Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
                <Link
                    href="/campaign"
                    className="px-4 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50"
                >
                    Save as Draft
                </Link>
                <button
                    type="button"
                    disabled={launching || !canLaunchCampaign(campaign.status)}
                    onClick={handleLaunch}
                    className="px-6 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                >
                    {launching ? "Launching..." : "Launch Campaign"}
                </button>
            </div>
        </div>
    );
}
