"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/authprovider";
import { useToast } from "@/context/toastprovider";

export default function LoginForm() {
    const router = useRouter();
    const { user, loading, login } = useAuth();
    const { showToast } = useToast();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!loading && user) {
            router.replace("/");
        }
    }, [loading, user, router]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);

        try {
            await login({
                email,
                password,
                deviceInfo: typeof navigator !== "undefined" ? navigator.userAgent : "web"
            });
            showToast("Logged in successfully!", "success");
        } catch (err) {
            const msg = err.response?.data?.message || "Login failed. Please try again.";
            setError(msg);
            showToast(msg, "error");
            if (err.response?.status === 403 && msg.toLowerCase().includes("otp")) {
                router.push(`/verifyotp?email=${encodeURIComponent(email)}`);
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">
            <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8 animate-slide-up">
                <h1 className="text-xl font-semibold text-slate-900">Login</h1>
                <p className="text-sm text-slate-500 mt-1">Sign in to your account</p>

                {error && (
                    <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                        {error}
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
                        <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                        <input
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                    >
                        {submitting ? "Signing in..." : "Login"}
                    </button>
                </form>

                <div className="mt-5 text-sm text-slate-600 text-center space-y-2">
                    <p>
                        <Link href="/forgotpassword" className="text-blue-600 hover:underline">
                            Forgot password?
                        </Link>
                    </p>
                    <p>
                        Don&apos;t have an account?{" "}
                        <Link href="/register" className="text-blue-600 font-medium hover:underline">
                            Register
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    );
}
