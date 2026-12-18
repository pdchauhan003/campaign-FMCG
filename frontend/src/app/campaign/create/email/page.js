import { Suspense } from "react";
import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const CampaignEmailStep = dynamic(() => import("@/components/campaigncomponents/campaignemailstep"), {
    loading: () => <PageLoader variant="wizard" />
});

export const metadata = {
    title: "Campaign Email & Follow-ups | Campaign Salesforce",
    description: "Design initial email and follow-up sequence.",
};

export default function CampaignEmailPage() {
    return (
        <AppShell>
            <Suspense fallback={<PageLoader variant="wizard" />}>
                <CampaignEmailStep />
            </Suspense>
        </AppShell>
    );
}
