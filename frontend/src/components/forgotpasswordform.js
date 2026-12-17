"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/api/api";
import { useAuth } from "@/context/authprovider";
import { useToast } from "@/context/toastprovider";

export default function ForgotPasswordForm() {
    const router = useRouter();
    const { user, loading } = useAuth();
    const { showToast } = useToast();

    const [step, setStep] = useState(1);
    const [email, setEmail] = useState("");
    const [otp, setOtp] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!loading && user) {
            router.replace("/");
        }
    }, [loading, user, router]);

    const handleRequestCode = async (e) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            const res = await api.post("/auth/forgot-password", { email });
            showToast(res.data?.message || "Reset code sent to your email.", "success");
            setStep(2);
        } catch (err) {
            const msg = err.response?.data?.message || "Failed to send reset code.";
            setError(msg);
            showToast(msg, "error");
        } finally {
            setSubmitting(false);
        }
    };

    const handleResetPassword = async (e) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            const res = await api.post("/auth/reset-password", { email, otp, newPassword });
            showToast(res.data?.message || "Password reset successfully! Please login.", "success");
            router.replace("/login");
        } catch (err) {
            const msg = err.response?.data?.message || "Failed to reset password.";
            setError(msg);
            showToast(msg, "error");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">
            <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8 animate-slide-up">
                <h1 className="text-xl font-semibold text-slate-900">Reset Password</h1>
                <p className="text-sm text-slate-500 mt-1">
                    {step === 1
                        ? "Enter your email to receive a 6-digit reset code"
                        : "Enter the 6-digit code and your new password"}
                </p>

                {error && (
                    <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                        {error}
                    </p>
                )}

                {step === 1 ? (
                    <form onSubmit={handleRequestCode} className="mt-5 space-y-4">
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

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {submitting ? "Sending..." : "Send Reset Code"}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">6-Digit Code</label>
                            <input
                                type="text"
                                required
                                minLength={6}
                                maxLength={6}
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                placeholder="123456"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 tracking-widest focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                            <input
                                type="password"
                                required
                                minLength={8}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Minimum 8 characters"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {submitting ? "Resetting..." : "Reset Password"}
                        </button>
                    </form>
                )}

                <p className="mt-5 text-sm text-slate-600 text-center">
                    <Link href="/login" className="text-blue-600 hover:underline">
                        Back to Login
                    </Link>
                </p>
            </div>
        </div>
    );
}
