import AppShell from "@/components/common/appshell";
import BulkImportForm from "@/components/accountscomponents/bulkimportform";

export const metadata = {
    title: "Bulk Import Pool Accounts | Campaign Salesforce",
    description: "Bulk import warm-up pool accounts from a CSV file.",
};

export default function BulkImportWarmupPoolPage() {
    return (
        <AppShell requireAdmin>
            <BulkImportForm
                title="Bulk Import Warm-up Pool"
                apiBase="/warmuppool"
                backHref="/warmuppool"
            />
        </AppShell>
    );
}
