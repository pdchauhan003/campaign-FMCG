"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/context/toastprovider";
import { useCampaign, useUpdateCampaign } from "@/queries/useCampaigns";
import CampaignStepper from "@/components/campaigncomponents/campaignstepper";
import { FormCardSkeleton } from "@/components/common/skeletons";

export default function CampaignEmailStep() {
    const searchParams = useSearchParams();
    const campaignId = searchParams.get("id");
    const { showToast } = useToast();
    const { data: campaign, isLoading, isError } = useCampaign(campaignId);

    useEffect(() => {
        if (isError) {
            showToast("Failed to load email sequence", "error");
        }
    }, [isError, showToast]);

    if (campaignId && isLoading && !campaign) {
        return (
            <div className="space-y-5">
                <CampaignStepper currentStep={2} campaignId={campaignId} />
                <FormCardSkeleton />
            </div>
        );
    }

    return (
        <CampaignEmailForm
            key={campaign?._id || campaignId || "new"}
            campaignId={campaignId}
            campaign={campaign}
        />
    );
}

function CampaignEmailForm({ campaignId, campaign }) {
    const router = useRouter();
    const { showToast } = useToast();

    const [stopOnReply, setStopOnReply] = useState(campaign?.stopOnReply !== false);
    const [initialEmail, setInitialEmail] = useState({
        name: campaign?.initialEmail?.name || "Initial Email",
        subject: campaign?.initialEmail?.subject || "",
        bodyHtml: campaign?.initialEmail?.bodyHtml || "",
        category: campaign?.initialEmail?.category || "general"
    });
    const [followUps, setFollowUps] = useState(campaign?.followUpTemplates || []);
    const [selectedIdx, setSelectedIdx] = useState(-1); // -1 = Initial Email, 0..6 = Follow-up
    const [previewMode, setPreviewMode] = useState(false);

    const updateCampaignMutation = useUpdateCampaign(campaignId);
    const saving = updateCampaignMutation.isPending;

    const addFollowUp = () => {
        if (followUps.length >= 7) return;
        const nextNum = followUps.length + 1;
        setFollowUps((prev) => [
            ...prev,
            {
                name: `Follow-up ${nextNum}`,
                subject: `Re: ${initialEmail.subject || "Following up"}`,
                bodyHtml: "Hi {{name}},\n\nJust following up on my previous email.\n\nBest regards,",
                delayDays: 2,
                sameThread: true
            }
        ]);
        setSelectedIdx(followUps.length);
    };

    const deleteFollowUp = (idx) => {
        setFollowUps((prev) => prev.filter((_, i) => i !== idx));
        setSelectedIdx(-1);
    };

    const activeEmail = selectedIdx === -1 ? initialEmail : followUps[selectedIdx] || initialEmail;

    const updateActiveEmail = (patch) => {
        if (selectedIdx === -1) {
            setInitialEmail((prev) => ({ ...prev, ...patch }));
        } else {
            setFollowUps((prev) =>
                prev.map((item, i) => (i === selectedIdx ? { ...item, ...patch } : item))
            );
        }
    };

    const saveAndNavigate = async (targetPath) => {
        if (!campaignId) {
            router.push("/campaign/create");
            return;
        }
        if (!initialEmail.subject.trim() || !initialEmail.bodyHtml.trim()) {
            showToast("Please enter Subject and Body for the Initial Email", "error");
            return;
        }

        try {
            await updateCampaignMutation.mutateAsync({
                stopOnReply,
                initialEmail,
                followUpTemplates: followUps,
                currentStep: 2
            });
            showToast("Email sequence saved", "success");
            router.push(`${targetPath}?id=${campaignId}`);
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to save email step", "error");
        }
    };

    return (
        <div className="space-y-5">
            <CampaignStepper currentStep={2} campaignId={campaignId} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Panel: Sequence */}
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 h-fit">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <h2 className="text-sm font-semibold text-slate-900">
                            Follow-up Configuration
                        </h2>
                        <span className="text-xs text-slate-500">
                            Total: {1 + followUps.length} Emails
                        </span>
                    </div>

                    <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                        <span>Stop On Reply</span>
                        <input
                            type="checkbox"
                            checked={stopOnReply}
                            onChange={(e) => setStopOnReply(e.target.checked)}
                            className="accent-blue-600 w-4 h-4"
                        />
                    </label>

                    <div className="space-y-2">
                        <button
                            type="button"
                            onClick={() => setSelectedIdx(-1)}
                            className={`w-full text-left p-3 rounded-lg border transition-all cursor-pointer ${
                                selectedIdx === -1
                                    ? "border-blue-600 bg-blue-50/70"
                                    : "border-slate-200 hover:bg-slate-50"
                            }`}
                        >
                            <p className="text-sm font-medium text-slate-900">Initial Email</p>
                            <p className="text-xs text-slate-500">Sent Immediately Upon Launch</p>
                        </button>

                        {followUps.map((fu, idx) => (
                            <div
                                key={idx}
                                onClick={() => setSelectedIdx(idx)}
                                className={`p-3 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                                    selectedIdx === idx
                                        ? "border-blue-600 bg-blue-50/70"
                                        : "border-slate-200 hover:bg-slate-50"
                                }`}
                            >
                                <div>
                                    <p className="text-sm font-medium text-slate-900">
                                        Follow-up {idx + 1}
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Sent {fu.delayDays} Day(s) After Previous
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        deleteFollowUp(idx);
                                    }}
                                    className="text-xs text-red-600 hover:underline cursor-pointer"
                                >
                                    Delete
                                </button>
                            </div>
                        ))}
                    </div>

                    <button
                        type="button"
                        disabled={followUps.length >= 7}
                        onClick={addFollowUp}
                        className="w-full py-2 text-xs font-medium border border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                        + Add Follow-up ({followUps.length}/7)
                    </button>
                </div>

                {/* Right Panel: Content & Preview */}
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                        <h3 className="text-base font-semibold text-slate-900">
                            {selectedIdx === -1 ? "Initial Email" : `Follow-up ${selectedIdx + 1}`}
                        </h3>

                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setPreviewMode(!previewMode)}
                                className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                                {previewMode ? "Edit Content" : "Preview Email"}
                            </button>
                        </div>
                    </div>

                    {selectedIdx !== -1 && (
                        <div className="flex flex-wrap items-center gap-4 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
                            <label className="flex items-center gap-2 text-slate-700">
                                <span>After</span>
                                <select
                                    value={activeEmail.delayDays ?? 1}
                                    onChange={(e) =>
                                        updateActiveEmail({ delayDays: Number(e.target.value) })
                                    }
                                    className="border border-slate-300 rounded px-2 py-1 bg-white text-slate-900"
                                >
                                    {[1, 2, 3, 5, 7, 14].map((d) => (
                                        <option key={d} value={d}>
                                            {d} Day{d > 1 ? "s" : ""}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={activeEmail.sameThread !== false}
                                    onChange={(e) =>
                                        updateActiveEmail({ sameThread: e.target.checked })
                                    }
                                    className="accent-blue-600"
                                />
                                <span>Same Thread</span>
                            </label>
                        </div>
                    )}

                    {previewMode ? (
                        <div className="border border-slate-200 rounded-lg p-4 space-y-3 text-sm bg-slate-50">
                            <div className="text-xs text-slate-500 space-y-1 border-b border-slate-200 pb-3">
                                <p>
                                    <strong>To:</strong> Example Contact &lt;contact@example.com&gt;
                                </p>
                                <p>
                                    <strong>From:</strong> Connected Account &lt;sender@company.com&gt;
                                </p>
                                <p>
                                    <strong>Subject:</strong> {activeEmail.subject || "(No subject)"}
                                </p>
                            </div>
                            <div className="whitespace-pre-wrap text-slate-800 min-h-[160px]">
                                {activeEmail.bodyHtml || "No content yet."}
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Subject Line <span className="text-blue-600">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={activeEmail.subject}
                                    onChange={(e) => updateActiveEmail({ subject: e.target.value })}
                                    placeholder="Quick question about {{company}}"
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                                />
                            </div>

                            <div>
                                <div className="flex justify-between mb-1">
                                    <label className="text-sm font-medium text-slate-700">
                                        Email Body <span className="text-blue-600">*</span>
                                    </label>
                                    <span className="text-xs text-slate-400">
                                        Tags: {"{{name}}"}, {"{{email}}"}, {"{{company}}"}
                                    </span>
                                </div>
                                <textarea
                                    rows={8}
                                    value={activeEmail.bodyHtml}
                                    onChange={(e) => updateActiveEmail({ bodyHtml: e.target.value })}
                                    placeholder="Hi {{name}},&#10;&#10;I noticed..."
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                                />
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-between pt-4 border-t border-slate-200">
                        <button
                            type="button"
                            onClick={() => saveAndNavigate("/campaign/create")}
                            className="px-4 py-2 text-sm border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                            ← Previous: Config
                        </button>
                        <button
                            type="button"
                            disabled={saving}
                            onClick={() => saveAndNavigate("/campaign/create/leads")}
                            className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
                        >
                            {saving ? "Saving..." : "Next: Leads →"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
