import AppShell from "@/components/appshell";
import AddLeadForm from "@/components/addleadform";

export const metadata = {
    title: "Add New Lead | Campaign Salesforce",
    description: "Add a new lead with contact details, source, status, and tags.",
};

export default function AddLeadPage() {
    return (
        <AppShell>
            <AddLeadForm />
        </AppShell>
    );
}
