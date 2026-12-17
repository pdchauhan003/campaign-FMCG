"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/api/api";
import { useToast } from "@/context/toastprovider";
import { INDUSTRIES, LEAD_SOURCES, LEAD_STATUSES } from "@/utils/leadconstants";

const INITIAL_FORM = {
    name: "",
    phone: "",
    email: "",
    company: "",
    country: "",
    industry: "",
    source: "website",
    status: "new",
    description: ""
};

export default function AddLeadForm() {
    const router = useRouter();
    const { showToast } = useToast();

    const [form, setForm] = useState(INITIAL_FORM);
    const [tags, setTags] = useState([]);
    const [tagInput, setTagInput] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const updateField = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleTagKeyDown = (e) => {
        if (e.key === "Enter" || e.key === " " || e.key === ",") {
            e.preventDefault();
            const clean = tagInput.trim().replace(/,$/, "");
            if (clean && tags.length < 5 && !tags.includes(clean)) {
                setTags((prev) => [...prev, clean]);
            }
            setTagInput("");
        }
    };

    const removeTag = (tagToRemove) => {
        setTags((prev) => prev.filter((t) => t !== tagToRemove));
    };

    const handleReset = () => {
        setForm(INITIAL_FORM);
        setTags([]);
        setTagInput("");
        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setSaving(true);
        try {
            await api.post("/leads", {
                ...form,
                tags
            });
            showToast("Lead added successfully!", "success");
            router.push("/leads");
        } catch (err) {
            const msg = err.response?.data?.message || "Failed to add lead.";
            setError(msg);
            showToast(msg, "error");
        } finally {
            setSaving(false);
        }
    };

    const summaryItems = [
        { label: "Full Name", value: Boolean(form.name.trim()), required: true },
        { label: "Phone Number", value: Boolean(form.phone.trim()), required: false },
        { label: "Email Address", value: Boolean(form.email.trim()), required: true },
        { label: "Company", value: Boolean(form.company.trim()), required: false },
        { label: "Country", value: Boolean(form.country.trim()), required: false },
        { label: "Industry", value: Boolean(form.industry), required: false },
        { label: "Lead Source", value: Boolean(form.source), required: true },
        { label: "Lead Status", value: Boolean(form.status), required: true },
        { label: "Tags", value: tags.length > 0, required: false },
        { label: "Description", value: Boolean(form.description.trim()), required: false }
    ];

    const completedCount = summaryItems.filter((item) => item.value).length;
    const canSubmit = Boolean(form.name.trim() && form.email.trim() && form.source && form.status);

    return (
        <div className="space-y-5">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                <div>
                    <h2 className="text-lg font-semibold text-slate-900">Add New Lead</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Enter lead details, contact info, and categorization.
                    </p>
                </div>
                <Link
                    href="/leads"
                    className="px-3.5 py-1.5 text-sm font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                >
                    ← Go Back
                </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Form */}
                <form
                    onSubmit={handleSubmit}
                    className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6"
                >
                    {error && (
                        <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                            {error}
                        </p>
                    )}

                    {/* Contact Info */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Full Name <span className="text-blue-600">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={form.name}
                                onChange={(e) => updateField("name", e.target.value)}
                                placeholder="e.g. Jane Prospect"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Phone Number
                            </label>
                            <input
                                type="text"
                                value={form.phone}
                                onChange={(e) => updateField("phone", e.target.value)}
                                placeholder="e.g. +91 98765 43210"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>

                        <div className="sm:col-span-2">
                            <label className="block text-sm font-medium text-slate-700 mb-1">
                                Email Address <span className="text-blue-600">*</span>
                            </label>
                            <input
                                type="email"
                                required
                                value={form.email}
                                onChange={(e) => updateField("email", e.target.value)}
                                placeholder="e.g. jane@example.com"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                            />
                        </div>
                    </div>

                    {/* Lead Profile */}
                    <div className="border-t border-slate-200 pt-5 space-y-4">
                        <h3 className="text-sm font-semibold text-slate-900">Lead Profile</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Company
                                </label>
                                <input
                                    type="text"
                                    value={form.company}
                                    onChange={(e) => updateField("company", e.target.value)}
                                    placeholder="e.g. Acme Corporation"
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Country
                                </label>
                                <input
                                    type="text"
                                    value={form.country}
                                    onChange={(e) => updateField("country", e.target.value)}
                                    placeholder="e.g. United States"
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Industry
                                </label>
                                <select
                                    value={form.industry}
                                    onChange={(e) => updateField("industry", e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                                >
                                    <option value="">Select industry</option>
                                    {INDUSTRIES.map((ind) => (
                                        <option key={ind} value={ind}>
                                            {ind}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Lead Source <span className="text-blue-600">*</span>
                                </label>
                                <select
                                    required
                                    value={form.source}
                                    onChange={(e) => updateField("source", e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                                >
                                    {LEAD_SOURCES.map((s) => (
                                        <option key={s.value} value={s.value}>
                                            {s.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">
                                    Lead Status <span className="text-blue-600">*</span>
                                </label>
                                <select
                                    required
                                    value={form.status}
                                    onChange={(e) => updateField("status", e.target.value)}
                                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                                >
                                    {LEAD_STATUSES.map((s) => (
                                        <option key={s.value} value={s.value}>
                                            {s.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Tags & Labels */}
                    <div className="border-t border-slate-200 pt-5 space-y-2">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-slate-900">Tags &amp; Labels</h3>
                            <span className="text-xs text-slate-500">{tags.length} / 5</span>
                        </div>
                        <input
                            type="text"
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onKeyDown={handleTagKeyDown}
                            disabled={tags.length >= 5}
                            placeholder="e.g. warm, priority (Space / Enter to add)"
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 disabled:bg-slate-50"
                        />
                        {tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {tags.map((tag) => (
                                    <span
                                        key={tag}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-blue-50 text-blue-700"
                                    >
                                        {tag}
                                        <button
                                            type="button"
                                            onClick={() => removeTag(tag)}
                                            className="hover:text-blue-900 cursor-pointer"
                                        >
                                            ×
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Notes & Extra Context */}
                    <div className="border-t border-slate-200 pt-5 space-y-2">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-slate-900">
                                Notes &amp; Extra Context
                            </h3>
                            <span className="text-xs text-slate-500">
                                {form.description.length} / 500
                            </span>
                        </div>
                        <textarea
                            rows={3}
                            maxLength={500}
                            value={form.description}
                            onChange={(e) => updateField("description", e.target.value)}
                            placeholder="e.g. Signed up via pricing page. Interested in enterprise plan."
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                        <button
                            type="button"
                            onClick={handleReset}
                            className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                            Reset
                        </button>
                        <button
                            type="submit"
                            disabled={!canSubmit || saving}
                            className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-[0.98] disabled:opacity-50 transition-all cursor-pointer"
                        >
                            {saving ? "Adding..." : "Add Lead"}
                        </button>
                    </div>
                </form>

                {/* Live Lead Summary Card */}
                <aside className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 h-fit">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <h3 className="text-sm font-semibold text-slate-900">Lead Summary</h3>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                            {completedCount} / 10
                        </span>
                    </div>

                    <p className="text-xs text-slate-500">
                        Fill required fields (Name, Email, Source &amp; Status).
                    </p>

                    <ul className="space-y-2 text-xs">
                        {summaryItems.map((item) => (
                            <li
                                key={item.label}
                                className="flex items-center justify-between py-1 border-b border-slate-100 last:border-0"
                            >
                                <span className="text-slate-700">
                                    {item.label}
                                    {item.required && <span className="text-blue-600 ml-0.5">*</span>}
                                </span>
                                <span
                                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                                        item.value
                                            ? "bg-blue-50 text-blue-700"
                                            : "bg-slate-100 text-slate-500"
                                    }`}
                                >
                                    {item.value ? "Set" : item.required ? "Empty" : "Optional"}
                                </span>
                            </li>
                        ))}
                    </ul>
                </aside>
            </div>
        </div>
    );
}
