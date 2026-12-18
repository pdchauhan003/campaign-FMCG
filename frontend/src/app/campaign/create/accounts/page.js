import { Suspense } from "react";
import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const CampaignAccountStep = dynamic(() => import("@/components/campaigncomponents/campaignaccountstep"), {
    loading: () => <PageLoader variant="wizard" />
});

export const metadata = {
    title: "Select Campaign Accounts | Campaign Salesforce",
    description: "Select verified sender accounts for this campaign.",
};

export default function CampaignAccountsPage() {
    return (
        <AppShell>
            <Suspense fallback={<PageLoader variant="wizard" />}>
                <CampaignAccountStep />
            </Suspense>
        </AppShell>
    );
}
