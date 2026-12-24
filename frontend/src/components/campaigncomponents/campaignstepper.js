"use client";

import Link from "next/link";
import { useCampaign } from "@/queries/useCampaigns";
import { canAccessStep, isStepCompleted } from "@/utils/campaignPermissions";

const STEPS = [
    { step: 1, key: "config", label: "Configuration", path: "/campaign/create" },
    { step: 2, key: "email", label: "Email", path: "/campaign/create/email" },
    { step: 3, key: "leads", label: "Leads", path: "/campaign/create/leads" },
    { step: 4, key: "accounts", label: "Accounts", path: "/campaign/create/accounts" },
    { step: 5, key: "distribution", label: "Distribution", path: "/campaign/create/distribution" },
    { step: 6, key: "schedule", label: "Schedule", path: "/campaign/create/scheduling" },
    { step: 7, key: "preview", label: "Review", path: "/campaign/create/preview" }
];

export default function CampaignStepper({ currentStep, campaignId }) {
    const { data: campaign } = useCampaign(campaignId);

    return (
        <div className="w-full bg-white border border-slate-200 rounded-xl p-3 shadow-xs overflow-x-auto no-scrollbar">
            <div className="grid grid-flow-col auto-cols-fr gap-2 min-w-[720px]">
                {STEPS.map((s) => {
                    const isActive = s.step === currentStep;
                    const isCompleted = s.step < currentStep || isStepCompleted(s.key, campaign);
                    const href = campaignId ? `${s.path}?id=${campaignId}` : s.path;
                    const canNavigate =
                        s.step === 1 || (Boolean(campaignId) && canAccessStep(s.step, campaign));

                    const badgeCls = isActive
                        ? "bg-blue-600 text-white shadow-xs"
                        : isCompleted
                        ? "bg-blue-50 text-blue-700 hover:bg-blue-100"
                        : "bg-slate-50 text-slate-500 hover:bg-slate-100";

                    const content = (
                        <span
                            className={`w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${badgeCls}`}
                        >
                            <span
                                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 ${
                                    isActive
                                        ? "bg-white text-blue-600"
                                        : isCompleted
                                        ? "bg-blue-600 text-white"
                                        : "bg-white text-slate-700 border border-slate-200"
                                }`}
                            >
                                {isCompleted && !isActive ? "✓" : s.step}
                            </span>
                            <span className="truncate">{s.label}</span>
                        </span>
                    );

                    return canNavigate ? (
                        <Link key={s.step} href={href} className="block">
                            {content}
                        </Link>
                    ) : (
                        <span key={s.step} className="block opacity-60 cursor-not-allowed">
                            {content}
                        </span>
                    );
                })}
            </div>
        </div>
    );
}
