import AppShell from "@/components/appshell";
import AccountManager from "@/components/accountmanager";

export const metadata = {
    title: "Warm-up Pool | Campaign Salesforce",
    description: "Manage admin warm-up pool accounts.",
};

export default function WarmupPoolPage() {
    return (
        <AppShell requireAdmin>
            <AccountManager
                title="Warm-up Pool"
                apiBase="/warmuppool"
                routeBase="/warmuppool"
                showHealth={false}
            />
        </AppShell>
    );
}
