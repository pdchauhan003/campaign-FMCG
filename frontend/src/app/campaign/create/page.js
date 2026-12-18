import { Suspense } from "react";
import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const CampaignConfigStep = dynamic(() => import("@/components/campaigncomponents/campaignconfigstep"), {
    loading: () => <PageLoader variant="wizard" />
});

export const metadata = {
    title: "Campaign Configuration | Campaign Salesforce",
    description: "Configure campaign name, category, type, and tags.",
};

export default function CreateCampaignPage() {
    return (
        <AppShell>
            <Suspense fallback={<PageLoader variant="wizard" />}>
                <CampaignConfigStep />
            </Suspense>
        </AppShell>
    );
}
