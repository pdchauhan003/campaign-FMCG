"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/context/authprovider";
import { useToast } from "@/context/toastprovider";
import { registerSchema } from "@/schemas/formSchemas";

export default function RegisterForm() {
    const router = useRouter();
    const { user, loading, register: registerUser } = useAuth();
    const { showToast } = useToast();
    const [error, setError] = useState("");

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting }
    } = useForm({
        resolver: zodResolver(registerSchema),
        defaultValues: { name: "", email: "", password: "" }
    });

    useEffect(() => {
        if (!loading && user) {
            router.replace("/");
        }
    }, [loading, user, router]);

    const onSubmit = async (values) => {
        setError("");
        try {
            const res = await registerUser({
                ...values,
                deviceInfo: typeof navigator !== "undefined" ? navigator.userAgent : "web"
            });
            showToast(
                res?.message || "Registration successful! 6-digit OTP sent to your email.",
                "success"
            );
            router.push(`/verifyotp?email=${encodeURIComponent(values.email)}`);
        } catch (err) {
            const msg = err.response?.data?.message || "Registration failed. Please try again.";
            setError(msg);
            showToast(msg, "error");
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8">
            <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8 animate-slide-up">
                <h1 className="text-xl font-semibold text-slate-900">Register</h1>
                <p className="text-sm text-slate-500 mt-1">Create a new account</p>

                {error && (
                    <p className="mt-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                        {error}
                    </p>
                )}

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-5 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                        <input
                            type="text"
                            {...register("name")}
                            placeholder="John Doe"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                        {errors.name && (
                            <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
                        )}
                    </div>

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
                        <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                        <input
                            type="password"
                            {...register("password")}
                            placeholder="Minimum 6 characters"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                        {errors.password && (
                            <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                    >
                        {isSubmitting ? "Creating account..." : "Register"}
                    </button>
                </form>

                <p className="mt-5 text-sm text-slate-600 text-center">
                    Already have an account?{" "}
                    <Link href="/login" className="text-blue-600 font-medium hover:underline">
                        Login
                    </Link>
                </p>
            </div>
        </div>
    );
}
