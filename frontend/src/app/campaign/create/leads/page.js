import { Suspense } from "react";
import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const CampaignLeadStep = dynamic(() => import("@/components/campaigncomponents/campaignleadstep"), {
    loading: () => <PageLoader variant="wizard" />
});

export const metadata = {
    title: "Select Campaign Leads | Campaign Salesforce",
    description: "Choose leads to target in this campaign.",
};

export default function CampaignLeadsPage() {
    return (
        <AppShell>
            <Suspense fallback={<PageLoader variant="wizard" />}>
                <CampaignLeadStep />
            </Suspense>
        </AppShell>
    );
}
