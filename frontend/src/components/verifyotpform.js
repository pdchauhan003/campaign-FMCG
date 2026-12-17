"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/authprovider";
import { useToast } from "@/context/toastprovider";

export default function VerifyOtpForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const initialEmail = searchParams.get("email") || "";
    const { user, loading, verifyOtp, resendOtp } = useAuth();
    const { showToast } = useToast();

    const [email, setEmail] = useState(initialEmail);
    const [otp, setOtp] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!loading && user) {
            router.replace("/");
        }
    }, [loading, user, router]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setMessage("");
        setSubmitting(true);

        try {
            const res = await verifyOtp({
                email,
                otp,
                deviceInfo: typeof navigator !== "undefined" ? navigator.userAgent : "web"
            });
            showToast(res?.message || "Email verified successfully! Please login.", "success");
        } catch (err) {
            const msg = err.response?.data?.message || "Invalid or expired OTP.";
            setError(msg);
            showToast(msg, "error");
        } finally {
            setSubmitting(false);
        }
    };

    const handleResend = async () => {
        if (!email) {
            setError("Please enter your email address first.");
            return;
        }
        setError("");
        setMessage("");
        try {
            const res = await resendOtp(email);
            const msg = res.message || "OTP sent.";
            setMessage(msg);
            showToast(msg, "success");
        } catch (err) {
            const msg = err.response?.data?.message || "Failed to resend OTP.";
            setError(msg);
            showToast(msg, "error");
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">
            <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8 animate-slide-up">
                <h1 className="text-xl font-semibold text-slate-900">Verify OTP</h1>
                <p className="text-sm text-slate-500 mt-1">
                    Enter the 6-digit code sent to your email
                </p>

                {error && (
                    <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                        {error}
                    </p>
                )}

                {message && (
                    <p className="mt-4 text-sm text-blue-700 bg-blue-50 border border-blue-200 rounded-lg p-2.5">
                        {message}
                    </p>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">6-Digit OTP</label>
                        <input
                            type="text"
                            required
                            maxLength={6}
                            minLength={6}
                            value={otp}
                            onChange={(e) => setOtp(e.target.value)}
                            placeholder="123456"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 tracking-widest focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                    >
                        {submitting ? "Verifying..." : "Verify & Continue"}
                    </button>
                </form>

                <div className="mt-5 flex items-center justify-between text-sm">
                    <button
                        type="button"
                        onClick={handleResend}
                        className="text-blue-600 hover:underline cursor-pointer"
                    >
                        Resend OTP
                    </button>
                    <Link href="/login" className="text-slate-600 hover:underline">
                        Back to Login
                    </Link>
                </div>
            </div>
        </div>
    );
}
