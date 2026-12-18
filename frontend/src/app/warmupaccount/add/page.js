import AppShell from "@/components/common/appshell";
import AddAccountForm from "@/components/accountscomponents/addaccountform";

export const metadata = {
    title: "Add Warm-up Account | Campaign Salesforce",
    description: "Verify and add your email account for warm-up.",
};

export default function AddWarmupAccountPage() {
    return (
        <AppShell>
            <AddAccountForm
                title="Add Warm-up Account"
                apiBase="/warmupaccount"
                backHref="/warmupaccount"
            />
        </AppShell>
    );
}
