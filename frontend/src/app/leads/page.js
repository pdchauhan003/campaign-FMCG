import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const LeadsManager = dynamic(() => import("@/components/leadscomponents/leadsmanager"), {
    loading: () => <PageLoader variant="table" />
});

export const metadata = {
    title: "Leads | Campaign Salesforce",
    description: "Manage campaign leads, sources, statuses, industries, and tags.",
};

export default function LeadsPage() {
    return (
        <AppShell>
            <LeadsManager />
        </AppShell>
    );
}
