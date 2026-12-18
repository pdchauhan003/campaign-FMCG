import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const CampaignList = dynamic(() => import("@/components/campaigncomponents/campaignlist"), {
    loading: () => <PageLoader variant="cards" />
});

export const metadata = {
    title: "Campaigns | Campaign Salesforce",
    description: "Create, schedule, and monitor email campaigns.",
};

export default function CampaignPage() {
    return (
        <AppShell>
            <CampaignList />
        </AppShell>
    );
}
