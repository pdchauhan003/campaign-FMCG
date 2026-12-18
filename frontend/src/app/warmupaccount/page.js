import dynamic from "next/dynamic";
import AppShell from "@/components/common/appshell";
import PageLoader from "@/components/common/pageloader";

const AccountManager = dynamic(() => import("@/components/accountscomponents/accountmanager"), {
    loading: () => <PageLoader variant="table" />
});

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
