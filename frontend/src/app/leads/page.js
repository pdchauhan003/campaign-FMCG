import AppShell from "@/components/appshell";
import LeadsManager from "@/components/leadsmanager";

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
