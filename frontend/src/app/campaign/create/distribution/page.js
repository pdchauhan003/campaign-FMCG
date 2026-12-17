import { Suspense } from "react";
import AppShell from "@/components/appshell";
import CampaignDistributionStep from "@/components/campaigndistributionstep";

export const metadata = {
    title: "Lead Distribution | Campaign Salesforce",
    description: "Configure round-robin or manual lead distribution.",
};

export default function CampaignDistributionPage() {
    return (
        <AppShell>
            <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading...</div>}>
                <CampaignDistributionStep />
            </Suspense>
        </AppShell>
    );
}
