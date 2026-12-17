import { Suspense } from "react";
import AppShell from "@/components/appshell";
import CampaignEmailStep from "@/components/campaignemailstep";

export const metadata = {
    title: "Campaign Email & Follow-ups | Campaign Salesforce",
    description: "Design initial email and follow-up sequence.",
};

export default function CampaignEmailPage() {
    return (
        <AppShell>
            <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading...</div>}>
                <CampaignEmailStep />
            </Suspense>
        </AppShell>
    );
}
