"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/context/toastprovider";
import { useCreateAccount, useVerifyAccount } from "@/queries/useAccounts";
import { addAccountSchema } from "@/schemas/formSchemas";
import AnimatedSelect from "@/components/common/animatedselect";

export default function AddAccountForm({ title, apiBase, backHref }) {
    const router = useRouter();
    const { showToast } = useToast();

    const [isVerified, setIsVerified] = useState(false);
    const [error, setError] = useState("");

    const verifyMutation = useVerifyAccount(apiBase);
    const createMutation = useCreateAccount(apiBase);
    const verifying = verifyMutation.isPending;
    const saving = createMutation.isPending;

    const {
        register,
        control,
        handleSubmit,
        getValues,
        trigger,
        formState: { errors }
    } = useForm({
        resolver: zodResolver(addAccountSchema),
        defaultValues: {
            name: "",
            email: "",
            appPassword: "",
            category: "gmail"
        }
    });

    const handleVerify = async () => {
        const valid = await trigger(["email", "appPassword"]);
        if (!valid) return;

        const { name, email, appPassword, category } = getValues();
        setError("");
        try {
            await verifyMutation.mutateAsync({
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
        }
    };

    const onSubmit = async (values) => {
        setError("");
        try {
            await createMutation.mutateAsync({
                ...values,
                isVerified
            });
            showToast("Account added successfully!", "success");
            router.push(backHref);
        } catch (err) {
            const msg = err.response?.data?.message || "Failed to add account.";
            setError(msg);
            showToast(msg, "error");
        }
    };

    return (
        <div className="w-full grid grid-cols-1 lg:grid-cols-3 gap-6 animate-slide-up">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-4">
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

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                        <input
                            type="text"
                            {...register("name")}
                            placeholder="Sender Account 1"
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
                            {...register("email", {
                                onChange: () => setIsVerified(false)
                            })}
                            placeholder="sender@gmail.com"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                        {errors.email && (
                            <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">App Password</label>
                        <input
                            type="password"
                            {...register("appPassword", {
                                onChange: () => setIsVerified(false)
                            })}
                            placeholder="16-character app password"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                        />
                        {errors.appPassword && (
                            <p className="mt-1 text-xs text-red-600">{errors.appPassword.message}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                        <Controller
                            name="category"
                            control={control}
                            render={({ field }) => (
                                <AnimatedSelect
                                    value={field.value}
                                    onChange={(e) => {
                                        field.onChange(e.target.value);
                                        setIsVerified(false);
                                    }}
                                    options={[
                                        { value: "gmail", label: "Gmail" },
                                        { value: "microsoft", label: "Microsoft" },
                                        { value: "yahoo", label: "Yahoo" },
                                        { value: "custom", label: "Custom" }
                                    ]}
                                />
                            )}
                        />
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

            <aside className="bg-white border border-slate-200 rounded-xl shadow-xs p-5 space-y-4 h-fit">
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h3 className="text-sm font-semibold text-slate-900">Connection Guide</h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        {isVerified ? "Verified" : "Pending"}
                    </span>
                </div>
                <div className="space-y-2.5 text-xs text-slate-600">
                    <p>1. Enable 2-Step Verification on your Gmail, Microsoft, or Yahoo account.</p>
                    <p>2. Generate a 16-character App Password and paste it above.</p>
                    <p>3. Click <strong>Verify</strong> to test SMTP &amp; DNS before saving.</p>
                </div>
            </aside>
        </div>
    );
}
