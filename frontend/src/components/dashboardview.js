"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import api from "@/api/api";
import { useAuth } from "@/context/authprovider";
import { useToast } from "@/context/toastprovider";
import AppShell from "@/components/appshell";

const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 17) return "Good Afternoon";
    return "Good Evening";
};

export default function DashboardView() {
    const { user } = useAuth();
    const { showToast } = useToast();

    const [range, setRange] = useState("monthly");
    const [chartTab, setChartTab] = useState("emails");
    const [greeting, setGreeting] = useState("Welcome");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setGreeting(getGreeting());
    }, []);
    const [stats, setStats] = useState({
        campaigns: {
            totalCampaigns: 0,
            active: 0,
            byStatus: { draft: 0, completed: 0 },
            emails: {
                recipients: 0,
                sent: 0,
                delivered: 0,
                failed: 0,
                bounced: 0,
                replied: 0,
                deliveryRate: 0
            }
        },
        leads: { totalLeads: 0 },
        activitySeries: [],
        recentCampaigns: []
    });

    const fetchDashboard = useCallback(async () => {
        setLoading(true);
        try {
            const res = await api.get("/dashboard/stats", { params: { range } });
            if (res.data?.data) {
                setStats(res.data.data);
            }
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to load dashboard", "error");
        } finally {
            setLoading(false);
        }
    }, [range, showToast]);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    const { campaigns, leads, activitySeries, recentCampaigns } = stats;
    const { emails, byStatus } = campaigns;
    const failedBounced = (emails.failed || 0) + (emails.bounced || 0);

    const maxBarValue = Math.max(
        1,
        ...activitySeries.map((item) =>
            chartTab === "emails" ? item.sent || 0 : item.campaigns || 0
        )
    );

    return (
        <AppShell>
            <div className="space-y-6">
                {/* Greeting & Range Switcher */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                    <div>
                        <h2 className="text-xl font-semibold text-slate-900">
                            {greeting}, {user?.name || "User"}
                        </h2>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Track your campaigns, delivery performance, and recent outreach activity.
                        </p>
                    </div>

                    <div className="inline-flex items-center p-1 rounded-full bg-slate-100 border border-slate-200 self-start sm:self-auto">
                        <button
                            type="button"
                            onClick={() => setRange("monthly")}
                            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all cursor-pointer ${
                                range === "monthly"
                                    ? "bg-blue-600 text-white shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            Monthly
                        </button>
                        <button
                            type="button"
                            onClick={() => setRange("daily")}
                            className={`px-3.5 py-1.5 text-xs font-medium rounded-full transition-all cursor-pointer ${
                                range === "daily"
                                    ? "bg-blue-600 text-white shadow-xs"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            Daily
                        </button>
                    </div>
                </div>

                {/* 5 Metric Cards */}
                <section
                    className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 transition-opacity duration-200 ${
                        loading ? "opacity-70" : "opacity-100"
                    }`}
                >
                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-blue-200 transition-colors">
                        <p className="text-xs font-medium text-slate-500">Total Campaigns</p>
                        <p className="text-2xl font-semibold text-slate-900 mt-1">
                            {campaigns.totalCampaigns}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            {byStatus?.draft || 0} drafts
                        </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-blue-200 transition-colors">
                        <p className="text-xs font-medium text-slate-500">Active Campaigns</p>
                        <p className="text-2xl font-semibold text-blue-600 mt-1">
                            {campaigns.active}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            {byStatus?.completed || 0} completed
                        </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-blue-200 transition-colors">
                        <p className="text-xs font-medium text-slate-500">Emails Delivered</p>
                        <p className="text-2xl font-semibold text-slate-900 mt-1">
                            {emails.delivered}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            {emails.sent} sent
                        </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-blue-200 transition-colors">
                        <p className="text-xs font-medium text-slate-500">Replies</p>
                        <p className="text-2xl font-semibold text-slate-900 mt-1">
                            {emails.replied}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            {emails.sent > 0 ? `${emails.deliveryRate}% delivery rate` : "No sends yet"}
                        </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs hover:border-blue-200 transition-colors">
                        <p className="text-xs font-medium text-slate-500">Total Leads</p>
                        <p className="text-2xl font-semibold text-slate-900 mt-1">
                            {leads.totalLeads}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            {emails.recipients} targeted
                        </p>
                    </div>
                </section>

                {/* Activity Chart + Recent Campaigns */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Campaign Activity */}
                    <section className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h3 className="text-base font-semibold text-slate-900">
                                    Campaign Activity
                                </h3>
                                <p className="text-xs text-slate-500">
                                    {range === "monthly" ? "Last 6 months" : "Last 14 days"}
                                </p>
                            </div>

                            <div className="inline-flex items-center p-1 rounded-full bg-slate-100 border border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => setChartTab("emails")}
                                    className={`px-3 py-1 text-xs font-medium rounded-full transition-all cursor-pointer ${
                                        chartTab === "emails"
                                            ? "bg-blue-600 text-white"
                                            : "text-slate-600 hover:text-slate-900"
                                    }`}
                                >
                                    Emails Sent
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setChartTab("campaigns")}
                                    className={`px-3 py-1 text-xs font-medium rounded-full transition-all cursor-pointer ${
                                        chartTab === "campaigns"
                                            ? "bg-blue-600 text-white"
                                            : "text-slate-600 hover:text-slate-900"
                                    }`}
                                >
                                    Campaigns
                                </button>
                            </div>
                        </div>

                        {/* 4 Summary KPIs */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                                <p className="text-[11px] font-medium text-slate-500 uppercase">Sent</p>
                                <p className="text-lg font-semibold text-slate-900 mt-0.5">
                                    {emails.sent}
                                </p>
                            </div>
                            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                                <p className="text-[11px] font-medium text-slate-500 uppercase">Delivered</p>
                                <p className="text-lg font-semibold text-blue-600 mt-0.5">
                                    {emails.delivered}
                                </p>
                            </div>
                            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                                <p className="text-[11px] font-medium text-slate-500 uppercase">Replied</p>
                                <p className="text-lg font-semibold text-slate-900 mt-0.5">
                                    {emails.replied}
                                </p>
                            </div>
                            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                                <p className="text-[11px] font-medium text-slate-500 uppercase">
                                    Failed / Bounced
                                </p>
                                <p className="text-lg font-semibold text-slate-900 mt-0.5">
                                    {failedBounced}
                                </p>
                            </div>
                        </div>

                        {/* Clean Bar Chart */}
                        <div className="h-48 flex items-end gap-2 pt-4 border-t border-slate-100">
                            {activitySeries.length === 0 ? (
                                <p className="w-full text-center text-xs text-slate-400 self-center">
                                    No activity recorded yet.
                                </p>
                            ) : (
                                activitySeries.map((bucket) => {
                                    const val =
                                        chartTab === "emails"
                                            ? bucket.sent || 0
                                            : bucket.campaigns || 0;
                                    const heightPct = Math.max(4, Math.round((val / maxBarValue) * 100));

                                    return (
                                        <div
                                            key={bucket.key}
                                            title={`${bucket.label}: ${val}`}
                                            className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                                        >
                                            <span className="text-[10px] text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                                {val}
                                            </span>
                                            <div
                                                style={{ height: `${heightPct}%` }}
                                                className="w-full max-w-[32px] rounded-t-md bg-blue-600/85 group-hover:bg-blue-600 transition-all duration-300"
                                            />
                                            <span className="text-[10px] text-slate-500 truncate max-w-full">
                                                {bucket.label}
                                            </span>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </section>

                    {/* Recent Campaigns */}
                    <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col justify-between space-y-4">
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h3 className="text-base font-semibold text-slate-900">
                                    Recent Campaigns
                                </h3>
                                <Link
                                    href="/campaign"
                                    className="text-xs font-medium text-blue-600 hover:underline"
                                >
                                    View All
                                </Link>
                            </div>

                            {recentCampaigns.length === 0 ? (
                                <p className="text-sm text-slate-500 py-8 text-center">
                                    No campaigns created yet.
                                </p>
                            ) : (
                                <div className="divide-y divide-slate-100">
                                    {recentCampaigns.map((c) => (
                                        <div
                                            key={c._id}
                                            className="py-3 flex items-center justify-between gap-3"
                                        >
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-slate-900 truncate">
                                                    {c.name}
                                                </p>
                                                <p className="text-xs text-slate-500 capitalize">
                                                    {c.category} · {c.recipientCount || 0} leads
                                                </p>
                                            </div>
                                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 capitalize shrink-0">
                                                {c.status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <Link
                            href="/campaign"
                            className="block w-full text-center py-2 text-xs font-medium border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
                        >
                            View All Campaigns →
                        </Link>
                    </section>
                </div>
            </div>
        </AppShell>
    );
}
