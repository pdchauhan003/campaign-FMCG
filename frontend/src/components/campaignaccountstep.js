"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import api from "@/api/api";
import { useToast } from "@/context/toastprovider";
import CampaignStepper from "@/components/campaignstepper";
import DataTable from "@/components/datatable";

export default function CampaignAccountStep() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const campaignId = searchParams.get("id");
    const { showToast } = useToast();

    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedIds, setSelectedIds] = useState([]);
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });
    const [saving, setSaving] = useState(false);

    const abortRef = useRef(null);

    useEffect(() => {
        if (!campaignId) return;
        api.get(`/campaigns/${campaignId}`)
            .then((res) => {
                const c = res.data?.data?.campaign;
                if (c?.accountIds) {
                    setSelectedIds(c.accountIds.map((a) => (typeof a === "string" ? a : a._id)));
                }
            })
            .catch(() => {});
    }, [campaignId]);

    const fetchAccounts = useCallback(async () => {
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setLoading(true);
        try {
            const res = await api.get("/warmupaccount", {
                params: { search, category: "all", page, limit },
                signal: controller.signal
            });
            setAccounts(res.data?.data?.accounts || []);
            setPagination(res.data?.data?.pagination || { total: 0, page: 1, limit, totalPages: 1 });
        } catch (err) {
            if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
            showToast("Failed to load sender accounts", "error");
        } finally {
            if (abortRef.current === controller) setLoading(false);
        }
    }, [search, page, limit, showToast]);

    useEffect(() => {
        const t = setTimeout(fetchAccounts, 250);
        return () => clearTimeout(t);
    }, [fetchAccounts]);

    const toggleAccount = (id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    };

    const saveAndNavigate = async (targetPath) => {
        if (!campaignId) return;
        setSaving(true);
        try {
            await api.patch(`/campaigns/${campaignId}`, {
                accountIds: selectedIds,
                currentStep: 4
            });
            router.push(`${targetPath}?id=${campaignId}`);
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to save selected accounts", "error");
        } finally {
            setSaving(false);
        }
    };

    const columns = [
        {
            key: "name",
            label: "Display Name",
            render: (acc) => (
                <div>
                    <p className="font-medium text-slate-900">{acc.name}</p>
                    <p className="text-xs text-slate-500">{acc.email}</p>
                </div>
            )
        },
        { key: "category", label: "Provider", cellClassName: "uppercase text-xs font-medium" },
        {
            key: "healthScore",
            label: "Health",
            render: (acc) => (
                <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                    {acc.healthScore ?? 0}%
                </span>
            )
        },
        {
            key: "status",
            label: "Status",
            cellClassName: "capitalize",
            render: (acc) =>
                (acc.healthScore ?? 0) >= 100 ? "Completed" : acc.activity || "Active"
        },
        {
            key: "dailyRemaining",
            label: "Daily Remaining Limit",
            render: (acc) => `${Math.max(0, (acc.dailyLimit || 50) - (acc.sentToday || 0))} / Day`
        },
        {
            key: "use",
            label: "Use",
            headerClassName: "text-right",
            cellClassName: "text-right",
            render: (acc) => {
                const isSelected = selectedIds.includes(acc._id);
                return (
                    <button
                        type="button"
                        onClick={() => toggleAccount(acc._id)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                            isSelected
                                ? "bg-blue-600 text-white"
                                : "border border-slate-300 text-slate-700 hover:bg-slate-100"
                        }`}
                    >
                        {isSelected ? "Selected ✓" : "Use"}
                    </button>
                );
            }
        }
    ];

    return (
        <div className="space-y-5">
            <CampaignStepper currentStep={4} campaignId={campaignId} />

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <h2 className="text-lg font-semibold text-slate-900">
                        Select Campaign Accounts
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                        Total Selected ({selectedIds.length})
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search accounts by name or email..."
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900"
                    />
                    <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        Clear Selection
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            setSelectedIds((prev) =>
                                Array.from(new Set([...prev, ...accounts.map((a) => a._id)]))
                            )
                        }
                        className="px-3 py-1.5 text-xs font-medium bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 cursor-pointer"
                    >
                        Select All
                    </button>
                </div>
            </div>

            <DataTable
                columns={columns}
                data={accounts}
                loading={loading}
                pagination={pagination}
                onPageChange={setPage}
                onLimitChange={(newLimit) => {
                    setLimit(newLimit);
                    setPage(1);
                }}
                emptyMessage="No sender accounts found. Add one in Warm-up Account first."
            />

            <div className="flex items-center justify-between">
                <button
                    type="button"
                    onClick={() => saveAndNavigate("/campaign/create/leads")}
                    className="px-4 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                    ← Previous
                </button>
                <button
                    type="button"
                    disabled={saving}
                    onClick={() => saveAndNavigate("/campaign/create/distribution")}
                    className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
                >
                    {saving ? "Saving..." : "Next Step →"}
                </button>
            </div>
        </div>
    );
}
