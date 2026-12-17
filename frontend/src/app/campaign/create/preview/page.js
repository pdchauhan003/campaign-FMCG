import { Suspense } from "react";
import AppShell from "@/components/appshell";
import CampaignPreviewStep from "@/components/campaignpreviewstep";

export const metadata = {
    title: "Review & Launch Campaign | Campaign Salesforce",
    description: "Review all campaign settings and launch.",
};

export default function CampaignPreviewPage() {
    return (
        <AppShell>
            <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading...</div>}>
                <CampaignPreviewStep />
            </Suspense>
        </AppShell>
    );
}
