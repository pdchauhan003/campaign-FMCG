import AppShell from "@/components/common/appshell";
import AddAccountForm from "@/components/accountscomponents/addaccountform";

export const metadata = {
    title: "Add Pool Account | Campaign Salesforce",
    description: "Verify and add an account to the warm-up pool.",
};

export default function AddWarmupPoolPage() {
    return (
        <AppShell requireAdmin>
            <AddAccountForm
                title="Add Warm-up Pool Account"
                apiBase="/warmuppool"
                backHref="/warmuppool"
            />
        </AppShell>
    );
}
