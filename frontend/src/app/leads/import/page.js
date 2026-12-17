import AppShell from "@/components/appshell";
import ImportLeadsForm from "@/components/importleadsform";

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
