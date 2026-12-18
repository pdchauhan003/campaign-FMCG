import dynamic from "next/dynamic";
import { AppShellSkeleton } from "@/components/common/skeletons";

const DashboardView = dynamic(() => import("@/components/dashboardcomponents/dashboardview"), {
    loading: () => <AppShellSkeleton />
});

export const metadata = {
    title: "Dashboard | Campaign Salesforce",
    description: "Monitor campaigns, email accounts, and warm-up health.",
};

export default function HomePage() {
    return <DashboardView />;
}
