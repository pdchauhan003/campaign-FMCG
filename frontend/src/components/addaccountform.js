"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/api/api";
import { useToast } from "@/context/toastprovider";

export default function AddAccountForm({ title, apiBase, backHref }) {
    const router = useRouter();
    const { showToast } = useToast();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [appPassword, setAppPassword] = useState("");
    const [category, setCategory] = useState("gmail");
    const [isVerified, setIsVerified] = useState(false);
    const [verifying, setVerifying] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const handleVerify = async () => {
        if (!email || !appPassword) {
            setError("Please enter email and app password to verify.");
            return;
        }
        setError("");
        setVerifying(true);
        try {
            await api.post(`${apiBase}/verify`, {
                name: name || undefined,
                email,
                appPassword,
                category
            });
            setIsVerified(true);
            showToast("Account verified successfully!", "success");
        } catch (err) {
            setIsVerified(false);
            const msg = err.response?.data?.message || "Verification failed.";
            setError(msg);
            showToast(msg, "error");
        } finally {
            setVerifying(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSaving(true);
        try {
            await api.post(apiBase, {
                name,
                email,
                appPassword,
                category,
                isVerified
            });
            showToast("Account added successfully!", "success");
            router.push(backHref);
        } catch (err) {
            const msg = err.response?.data?.message || "Failed to add account.";
            setError(msg);
            showToast(msg, "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-4 animate-slide-up">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                <Link href={backHref} className="text-sm text-blue-600 hover:underline">
                    Back
                </Link>
            </div>

            {error && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
                    {error}
                </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                    <input
                        type="text"
                        required
                        minLength={2}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Sender Account 1"
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => {
                            setEmail(e.target.value);
                            setIsVerified(false);
                        }}
                        placeholder="sender@gmail.com"
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">App Password</label>
                    <input
                        type="password"
                        required
                        minLength={4}
                        value={appPassword}
                        onChange={(e) => {
                            setAppPassword(e.target.value);
                            setIsVerified(false);
                        }}
                        placeholder="16-character app password"
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                    <select
                        value={category}
                        onChange={(e) => {
                            setCategory(e.target.value);
                            setIsVerified(false);
                        }}
                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                    >
                        <option value="gmail">Gmail</option>
                        <option value="microsoft">Microsoft</option>
                        <option value="yahoo">Yahoo</option>
                        <option value="custom">Custom</option>
                    </select>
                </div>

                <div className="pt-1">
                    {!isVerified ? (
                        <button
                            type="button"
                            onClick={handleVerify}
                            disabled={verifying}
                            className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {verifying ? "Verifying..." : "Verify"}
                        </button>
                    ) : (
                        <button
                            type="submit"
                            disabled={saving}
                            className="w-full bg-blue-600 text-white text-sm font-medium py-2.5 rounded-lg hover:bg-blue-700 active:scale-[0.99] disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {saving ? "Saving..." : "Save Account"}
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
}
