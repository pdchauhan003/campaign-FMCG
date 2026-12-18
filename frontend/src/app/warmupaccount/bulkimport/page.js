import AppShell from "@/components/common/appshell";
import BulkImportForm from "@/components/accountscomponents/bulkimportform";

export const metadata = {
    title: "Bulk Import Warm-up Accounts | Campaign Salesforce",
    description: "Bulk import warm-up accounts from a CSV file.",
};

export default function BulkImportWarmupAccountPage() {
    return (
        <AppShell>
            <BulkImportForm
                title="Bulk Import Warm-up Accounts"
                apiBase="/warmupaccount"
                backHref="/warmupaccount"
            />
        </AppShell>
    );
}
