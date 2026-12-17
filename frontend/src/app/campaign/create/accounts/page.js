import { Suspense } from "react";
import AppShell from "@/components/appshell";
import CampaignAccountStep from "@/components/campaignaccountstep";

export const metadata = {
    title: "Select Campaign Accounts | Campaign Salesforce",
    description: "Select verified sender accounts for this campaign.",
};

export default function CampaignAccountsPage() {
    return (
        <AppShell>
            <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading...</div>}>
                <CampaignAccountStep />
            </Suspense>
        </AppShell>
    );
}
