import { Suspense } from "react";
import VerifyOtpForm from "@/components/authcomponents/verifyotpform";

export const metadata = {
    title: "Verify OTP | Campaign Salesforce",
    description: "Verify your email address with a 6-digit OTP.",
};

export default function VerifyOtpPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center bg-gray-50 text-sm text-gray-600">Loading...</div>}>
            <VerifyOtpForm />
        </Suspense>
    );
}
