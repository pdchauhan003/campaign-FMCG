import { Suspense } from "react";
import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const CampaignDistributionStep = dynamic(() => import("@/components/campaigncomponents/campaigndistributionstep"), {
    loading: () => <PageLoader variant="wizard" />
});

export const metadata = {
    title: "Lead Distribution | Campaign Salesforce",
    description: "Configure round-robin or manual lead distribution.",
};

export default function CampaignDistributionPage() {
    return (
        <AppShell>
            <Suspense fallback={<PageLoader variant="wizard" />}>
                <CampaignDistributionStep />
            </Suspense>
        </AppShell>
    );
}
