import { Suspense } from "react";
import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const CampaignPreviewStep = dynamic(() => import("@/components/campaigncomponents/campaignpreviewstep"), {
    loading: () => <PageLoader variant="wizard" />
});

export const metadata = {
    title: "Review & Launch Campaign | Campaign Salesforce",
    description: "Review all campaign settings and launch.",
};

export default function CampaignPreviewPage() {
    return (
        <AppShell>
            <Suspense fallback={<PageLoader variant="wizard" />}>
                <CampaignPreviewStep />
            </Suspense>
        </AppShell>
    );
}
