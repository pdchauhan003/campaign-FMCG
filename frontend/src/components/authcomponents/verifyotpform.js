"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/context/authprovider";
import { useToast } from "@/context/toastprovider";
import { verifyOtpSchema } from "@/schemas/formSchemas";

export default function VerifyOtpForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const initialEmail = searchParams.get("email") || "";
    const { user, loading, verifyOtp, resendOtp } = useAuth();
    const { showToast } = useToast();

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const {
        register,
        handleSubmit,
        getValues,
        formState: { errors, isSubmitting }
    } = useForm({
        resolver: zodResolver(verifyOtpSchema),
        defaultValues: { email: initialEmail, otp: "" }
    });

    useEffect(() => {
        if (!loading && user) {
            router.replace("/");
        }
    }, [loading, user, router]);

    const onSubmit = async (values) => {
        setError("");
        setMessage("");
        try {
            const res = await verifyOtp({
                ...values,
                deviceInfo: typeof navigator !== "undefined" ? navigator.userAgent : "web"
            });
            showToast(res?.message || "Email verified successfully! Please login.", "success");
        } catch (err) {
            const msg = err.response?.data?.message || "Invalid or expired OTP.";
            setError(msg);
            showToast(msg, "error");
        }
    };

    const handleResend = async () => {
        const email = getValues("email")?.trim();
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

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                        <input
                            type="email"
                            {...register("email")}
                            placeholder="you@example.com"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                        {errors.email && (
                            <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">6-Digit OTP</label>
                        <input
                            type="text"
                            maxLength={6}
                            {...register("otp")}
                            placeholder="123456"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 tracking-widest focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                        {errors.otp && (
                            <p className="mt-1 text-xs text-red-600">{errors.otp.message}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                    >
                        {isSubmitting ? "Verifying..." : "Verify OTP"}
                    </button>
                </form>

                <div className="mt-5 text-sm text-slate-600 text-center space-y-2">
                    <button
                        type="button"
                        onClick={handleResend}
                        className="text-blue-600 font-medium hover:underline cursor-pointer"
                    >
                        Resend OTP
                    </button>
                    <p>
                        <Link href="/login" className="text-slate-500 hover:underline">
                            Back to Login
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
