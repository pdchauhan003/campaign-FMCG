import AppShell from "@/components/appshell";
import AddAccountForm from "@/components/addaccountform";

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
