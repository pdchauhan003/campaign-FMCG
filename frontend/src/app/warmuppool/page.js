import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const AccountManager = dynamic(() => import("@/components/accountscomponents/accountmanager"), {
    loading: () => <PageLoader variant="table" />
});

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
