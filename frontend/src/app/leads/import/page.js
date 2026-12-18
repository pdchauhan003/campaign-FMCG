import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const ImportLeadsForm = dynamic(() => import("@/components/leadscomponents/importleadsform"), {
    loading: () => <PageLoader variant="form" />
});

export const metadata = {
    title: "Import Leads | Campaign Salesforce",
    description: "Bulk import leads from a CSV file.",
};

export default function ImportLeadsPage() {
    return (
        <AppShell>
            <ImportLeadsForm />
        </AppShell>
    );
}
