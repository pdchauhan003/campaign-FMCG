import AppShell from "@/components/appshell";
import AccountManager from "@/components/accountmanager";

export const metadata = {
    title: "Warm-up Account | Campaign Salesforce",
    description: "Manage your email accounts and warm-up health.",
};

export default function WarmupAccountPage() {
    return (
        <AppShell>
            <AccountManager
                title="Warm-up Account"
                apiBase="/warmupaccount"
                routeBase="/warmupaccount"
                showHealth={true}
            />
        </AppShell>
    );
}
