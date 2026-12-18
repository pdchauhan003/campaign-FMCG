import { Suspense } from "react";
import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const CampaignSchedulingStep = dynamic(() => import("@/components/campaigncomponents/campaignschedulingstep"), {
    loading: () => <PageLoader variant="wizard" />
});

export const metadata = {
    title: "Campaign Schedule | Campaign Salesforce",
    description: "Configure instant or timezone-based campaign scheduling.",
};

export default function CampaignSchedulingPage() {
    return (
        <AppShell>
            <Suspense fallback={<PageLoader variant="wizard" />}>
                <CampaignSchedulingStep />
            </Suspense>
        </AppShell>
    );
}
