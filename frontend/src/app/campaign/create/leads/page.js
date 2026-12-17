import { Suspense } from "react";
import AppShell from "@/components/appshell";
import CampaignLeadStep from "@/components/campaignleadstep";

export const metadata = {
    title: "Select Campaign Leads | Campaign Salesforce",
    description: "Choose leads to target in this campaign.",
};

export default function CampaignLeadsPage() {
    return (
        <AppShell>
            <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading...</div>}>
                <CampaignLeadStep />
            </Suspense>
        </AppShell>
    );
}
