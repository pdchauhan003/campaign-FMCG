import AppShell from "@/components/appshell";
import CampaignList from "@/components/campaignlist";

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
