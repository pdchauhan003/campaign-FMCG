"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/api/api";
import { useToast } from "@/context/toastprovider";
import CampaignStepper from "@/components/campaignstepper";
import { CAMPAIGN_CATEGORIES, CAMPAIGN_TYPES } from "@/utils/campaignconstants";

export default function CampaignConfigStep() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const campaignId = searchParams.get("id");
    const { showToast } = useToast();

    const [name, setName] = useState("");
    const [category, setCategory] = useState("cold-outreach");
    const [campaignType, setCampaignType] = useState("single");
    const [tags, setTags] = useState([]);
    const [tagInput, setTagInput] = useState("");
    const [description, setDescription] = useState("");
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!campaignId) return;
        api.get(`/campaigns/${campaignId}`)
            .then((res) => {
                const c = res.data?.data?.campaign;
                if (!c) return;
                setName(c.name || "");
                setCategory(c.category || "cold-outreach");
                setCampaignType(c.campaignType || "single");
                setTags(c.tags || []);
                setDescription(c.description || "");
            })
            .catch(() => showToast("Failed to load campaign draft", "error"));
    }, [campaignId, showToast]);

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
        setSaving(true);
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
                await api.patch(`/campaigns/${id}`, { ...payload, currentStep: 1 });
            } else {
                const res = await api.post("/campaigns", payload);
                id = res.data?.data?.campaign?._id;
            }

            showToast("Configuration saved", "success");
            if (goNext && id) {
                router.push(`/campaign/create/email?id=${id}`);
            } else if (id && !campaignId) {
                router.replace(`/campaign/create?id=${id}`);
            }
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to save configuration", "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-5">
            <CampaignStepper currentStep={1} campaignId={campaignId} />

            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5 max-w-3xl">
                <div>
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
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Category <span className="text-blue-600">*</span>
                            </label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900"
                            >
                                {CAMPAIGN_CATEGORIES.map((c) => (
                                    <option key={c.value} value={c.value}>
                                        {c.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Campaign Type <span className="text-blue-600">*</span>
                            </label>
                            <select
                                value={campaignType}
                                onChange={(e) => setCampaignType(e.target.value)}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900"
                            >
                                {CAMPAIGN_TYPES.map((t) => (
                                    <option key={t.value} value={t.value}>
                                        {t.label}
                                    </option>
                                ))}
                            </select>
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
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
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
                                            onClick={() => setTags((prev) => prev.filter((x) => x !== t))}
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
                            <label className="text-sm font-medium text-slate-700">Description</label>
                            <span className="text-xs text-slate-400">{description.length} / 500</span>
                        </div>
                        <textarea
                            rows={3}
                            maxLength={500}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Describe the goal of this campaign..."
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
                    <Link
                        href="/campaign"
                        className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50"
                    >
                        Back to Campaigns
                    </Link>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => saveConfig(false)}
                            className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                            Save Draft
                        </button>
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => saveConfig(true)}
                            className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-[0.98] cursor-pointer"
                        >
                            {saving ? "Saving..." : "Next Step →"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
