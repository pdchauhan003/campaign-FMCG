"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/context/authprovider";
import { useToast } from "@/context/toastprovider";
import { useForgotPassword, useResetPassword } from "@/queries/useAuthMutations";
import { forgotPasswordRequestSchema, resetPasswordSchema } from "@/schemas/formSchemas";

export default function ForgotPasswordForm() {
    const router = useRouter();
    const { user, loading } = useAuth();
    const { showToast } = useToast();

    const [step, setStep] = useState(1);
    const [savedEmail, setSavedEmail] = useState("");
    const [error, setError] = useState("");

    const forgotPasswordMutation = useForgotPassword();
    const resetPasswordMutation = useResetPassword();
    const submitting = forgotPasswordMutation.isPending || resetPasswordMutation.isPending;

    const requestForm = useForm({
        resolver: zodResolver(forgotPasswordRequestSchema),
        defaultValues: { email: "" }
    });

    const resetForm = useForm({
        resolver: zodResolver(resetPasswordSchema),
        defaultValues: { email: "", otp: "", newPassword: "" }
    });

    useEffect(() => {
        if (!loading && user) {
            router.replace("/");
        }
    }, [loading, user, router]);

    const handleRequestCode = async ({ email }) => {
        setError("");
        try {
            const data = await forgotPasswordMutation.mutateAsync(email);
            showToast(data?.message || "Reset code sent to your email.", "success");
            setSavedEmail(email);
            resetForm.setValue("email", email);
            setStep(2);
        } catch (err) {
            const msg = err.response?.data?.message || "Failed to send reset code.";
            setError(msg);
            showToast(msg, "error");
        }
    };

    const handleResetPassword = async ({ email, otp, newPassword }) => {
        setError("");
        try {
            const data = await resetPasswordMutation.mutateAsync({
                email: email || savedEmail,
                otp,
                newPassword
            });
            showToast(data?.message || "Password reset successfully! Please login.", "success");
            router.replace("/login");
        } catch (err) {
            const msg = err.response?.data?.message || "Failed to reset password.";
            setError(msg);
            showToast(msg, "error");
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
                    <form
                        onSubmit={requestForm.handleSubmit(handleRequestCode)}
                        noValidate
                        className="mt-5 space-y-4"
                    >
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                            <input
                                type="email"
                                {...requestForm.register("email")}
                                placeholder="you@example.com"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                            />
                            {requestForm.formState.errors.email && (
                                <p className="mt-1 text-xs text-red-600">
                                    {requestForm.formState.errors.email.message}
                                </p>
                            )}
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
                    <form
                        onSubmit={resetForm.handleSubmit(handleResetPassword)}
                        noValidate
                        className="mt-5 space-y-4"
                    >
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">6-Digit Code</label>
                            <input
                                type="text"
                                maxLength={6}
                                {...resetForm.register("otp")}
                                placeholder="123456"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 tracking-widest focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                            />
                            {resetForm.formState.errors.otp && (
                                <p className="mt-1 text-xs text-red-600">
                                    {resetForm.formState.errors.otp.message}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                            <input
                                type="password"
                                {...resetForm.register("newPassword")}
                                placeholder="Minimum 8 characters"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                            />
                            {resetForm.formState.errors.newPassword && (
                                <p className="mt-1 text-xs text-red-600">
                                    {resetForm.formState.errors.newPassword.message}
                                </p>
                            )}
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
