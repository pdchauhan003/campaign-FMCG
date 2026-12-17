import { Suspense } from "react";
import AppShell from "@/components/appshell";
import CampaignConfigStep from "@/components/campaignconfigstep";

export const metadata = {
    title: "Campaign Configuration | Campaign Salesforce",
    description: "Configure campaign name, category, type, and tags.",
};

export default function CreateCampaignPage() {
    return (
        <AppShell>
            <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading...</div>}>
                <CampaignConfigStep />
            </Suspense>
        </AppShell>
    );
}
