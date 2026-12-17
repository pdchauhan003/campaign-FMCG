import { Suspense } from "react";
import AppShell from "@/components/appshell";
import CampaignSchedulingStep from "@/components/campaignschedulingstep";

export const metadata = {
    title: "Campaign Schedule | Campaign Salesforce",
    description: "Configure instant or timezone-based campaign scheduling.",
};

export default function CampaignSchedulingPage() {
    return (
        <AppShell>
            <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading...</div>}>
                <CampaignSchedulingStep />
            </Suspense>
        </AppShell>
    );
}
