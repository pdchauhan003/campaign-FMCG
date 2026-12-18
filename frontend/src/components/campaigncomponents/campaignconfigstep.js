"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import { useCampaign, useCreateCampaign, useUpdateCampaign } from "@/queries/useCampaigns";
import CampaignStepper from "@/components/campaigncomponents/campaignstepper";
import { FormCardSkeleton } from "@/components/common/skeletons";
import { CAMPAIGN_CATEGORIES, CAMPAIGN_TYPES } from "@/utils/campaignconstants";
import AnimatedSelect from "@/components/common/animatedselect";

export default function CampaignConfigStep() {
    const searchParams = useSearchParams();
    const campaignId = searchParams.get("id");
    const { showToast } = useToast();
    const { data: campaign, isLoading, isError } = useCampaign(campaignId);

    useEffect(() => {
        if (isError) {
            showToast("Failed to load campaign draft", "error");
        }
    }, [isError, showToast]);

    if (campaignId && isLoading && !campaign) {
        return (
            <div className="space-y-5">
                <CampaignStepper currentStep={1} campaignId={campaignId} />
                <FormCardSkeleton />
            </div>
        );
    }

    return (
        <CampaignConfigForm
            key={campaign?._id || campaignId || "new"}
            campaignId={campaignId}
            campaign={campaign}
        />
    );
}

function CampaignConfigForm({ campaignId, campaign }) {
    const router = useRouter();
    const { showToast } = useToast();

    const [name, setName] = useState(campaign?.name || "");
    const [category, setCategory] = useState(campaign?.category || "cold-outreach");
    const [campaignType, setCampaignType] = useState(campaign?.campaignType || "single");
    const [tags, setTags] = useState(campaign?.tags || []);
    const [tagInput, setTagInput] = useState("");
    const [description, setDescription] = useState(campaign?.description || "");

    const createCampaignMutation = useCreateCampaign();
    const updateCampaignMutation = useUpdateCampaign(campaignId);
    const saving = createCampaignMutation.isPending || updateCampaignMutation.isPending;

    const handleTagKeyDown = (e) => {
        if (e.key === "Enter" || e.key === " " || e.key === ",") {
            e.preventDefault();
            const clean = tagInput.trim().replace(/,$/, "");
            if (clean && tags.length < 5 && !tags.includes(clean)) {
                setTags((prev) => [...prev, clean]);
            }
            setTagInput("");
        }
    };

    const saveConfig = async (goNext) => {
        if (!name.trim()) {
            showToast("Campaign Name is required", "error");
            return;
        }
        try {
            const payload = {
                name: name.trim(),
                category,
                campaignType,
                tags,
                description: description.trim()
            };

            let id = campaignId;
            if (id) {
                await updateCampaignMutation.mutateAsync({ ...payload, currentStep: 1 });
            } else {
                const created = await createCampaignMutation.mutateAsync(payload);
                id = created?._id;
            }

            showToast("Configuration saved", "success");
            if (goNext && id) {
                router.push(`/campaign/create/email?id=${id}`);
            } else if (id && !campaignId) {
                router.replace(`/campaign/create?id=${id}`);
            }
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to save configuration", "error");
        }
    };

    const selectedCategoryLabel =
        CAMPAIGN_CATEGORIES.find((c) => c.value === category)?.label || category;
    const selectedTypeLabel =
        CAMPAIGN_TYPES.find((t) => t.value === campaignType)?.label || campaignType;

    return (
        <div className="w-full space-y-5">
            <CampaignStepper currentStep={1} campaignId={campaignId} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Configuration Form */}
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
                    <div className="border-b border-slate-200 pb-4">
                        <h2 className="text-lg font-semibold text-slate-900">Basic Information</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Essential details to identify and organize your campaign.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <div>
                            <div className="flex justify-between mb-1">
                                <label className="text-sm font-medium text-slate-700">
                                    Campaign Name <span className="text-blue-600">*</span>
                                </label>
                                <span className="text-xs text-slate-400">{name.length} / 100</span>
                            </div>
                            <input
                                type="text"
                                maxLength={100}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Q1 Enterprise Outreach"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Category <span className="text-blue-600">*</span>
                                </label>
                                <AnimatedSelect
                                    value={category}
                                    onChange={(e) => setCategory(e.target.value)}
                                    options={CAMPAIGN_CATEGORIES}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Campaign Type <span className="text-blue-600">*</span>
                                </label>
                                <AnimatedSelect
                                    value={campaignType}
                                    onChange={(e) => setCampaignType(e.target.value)}
                                    options={CAMPAIGN_TYPES}
                                />
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between mb-1">
                                <label className="text-sm font-medium text-slate-700">Tags</label>
                                <span className="text-xs text-slate-400">{tags.length} / 5</span>
                            </div>
                            <input
                                type="text"
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={handleTagKeyDown}
                                disabled={tags.length >= 5}
                                placeholder="Space / Enter to add tag"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                            />
                            {tags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 mt-2">
                                    {tags.map((t) => (
                                        <span
                                            key={t}
                                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-blue-50 text-blue-700"
                                        >
                                            {t}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setTags((prev) => prev.filter((x) => x !== t))
                                                }
                                                className="cursor-pointer"
                                            >
                                                ×
                                            </button>
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div>
                            <div className="flex justify-between mb-1">
                                <label className="text-sm font-medium text-slate-700">
                                    Description
                                </label>
                                <span className="text-xs text-slate-400">
                                    {description.length} / 500
                                </span>
                            </div>
                            <textarea
                                rows={4}
                                maxLength={500}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Describe the goal of this campaign..."
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                        <Link
                            href="/campaign"
                            className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                            ← Back to Campaigns
                        </Link>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => saveConfig(false)}
                                className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                                Save Draft
                            </button>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => saveConfig(true)}
                                className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-[0.98] transition-all cursor-pointer"
                            >
                                {saving ? "Saving..." : "Next Step →"}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Live Summary Sidebar */}
                <aside className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 h-fit">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <h3 className="text-sm font-semibold text-slate-900">Configuration Summary</h3>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                            Step 1 / 7
                        </span>
                    </div>

                    <div className="space-y-3 text-xs">
                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                            <p className="text-slate-500">Campaign Name</p>
                            <p className="font-semibold text-slate-900 mt-0.5 truncate">
                                {name.trim() || "Not set yet"}
                            </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                <p className="text-slate-500">Category</p>
                                <p className="font-semibold text-slate-900 mt-0.5">
                                    {selectedCategoryLabel}
                                </p>
                            </div>
                            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                                <p className="text-slate-500">Type</p>
                                <p className="font-semibold text-slate-900 mt-0.5">
                                    {selectedTypeLabel}
                                </p>
                            </div>
                        </div>

                        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                            <p className="text-slate-500">Tags ({tags.length}/5)</p>
                            <p className="font-medium text-slate-800 mt-0.5">
                                {tags.length > 0 ? tags.join(", ") : "None added"}
                            </p>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}
