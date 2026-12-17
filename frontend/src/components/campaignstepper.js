"use client";

import Link from "next/link";

const STEPS = [
    { step: 1, label: "Configuration", path: "/campaign/create" },
    { step: 2, label: "Email", path: "/campaign/create/email" },
    { step: 3, label: "Leads", path: "/campaign/create/leads" },
    { step: 4, label: "Accounts", path: "/campaign/create/accounts" },
    { step: 5, label: "Account Distribution", path: "/campaign/create/distribution" },
    { step: 6, label: "Schedule", path: "/campaign/create/scheduling" },
    { step: 7, label: "Review", path: "/campaign/create/preview" }
];

export default function CampaignStepper({ currentStep, campaignId }) {
    return (
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-2 min-w-max">
                {STEPS.map((s) => {
                    const isActive = s.step === currentStep;
                    const isCompleted = s.step < currentStep;
                    const href = campaignId ? `${s.path}?id=${campaignId}` : s.path;
                    const canNavigate = Boolean(campaignId) || s.step === 1;

                    const badgeCls = isActive
                        ? "bg-blue-600 text-white shadow-xs"
                        : isCompleted
                        ? "bg-blue-50 text-blue-700 hover:bg-blue-100"
                        : "bg-slate-50 text-slate-500 hover:bg-slate-100";

                    const content = (
                        <span
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${badgeCls}`}
                        >
                            <span className="w-5 h-5 rounded-full bg-white/80 text-slate-800 flex items-center justify-center text-[11px] font-semibold">
                                {isCompleted ? "✓" : s.step}
                            </span>
                            {s.label}
                        </span>
                    );

                    return canNavigate ? (
                        <Link key={s.step} href={href}>
                            {content}
                        </Link>
                    ) : (
                        <span key={s.step} className="opacity-60 cursor-not-allowed">
                            {content}
                        </span>
                    );
                })}
            </div>
        </div>
    );
}
