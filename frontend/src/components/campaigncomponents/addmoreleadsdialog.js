"use client";

import { useState, useMemo, useCallback } from "react";
import { useToast } from "@/context/toastprovider";
import { useLeads } from "@/queries/useLeads";
import { useAddMoreLeads } from "@/queries/useCampaigns";
import useDebounce from "@/hooks/useDebounce";
import Modal from "@/components/common/modal";
import SearchInput from "@/components/common/searchinput";
import DataTable from "@/components/common/datatable";

export default function AddMoreLeadsDialog({ campaign, onClose }) {
    const { showToast } = useToast();
    const [step, setStep] = useState(1); // 1 = select leads, 2 = manual distribution (if manual)
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [selectedIds, setSelectedIds] = useState([]);
    const [extraAllocations, setExtraAllocations] = useState({});

    const debouncedSearch = useDebounce(search.trim(), 400);

    const existingLeadSet = useMemo(
        () => new Set((campaign?.leadIds || []).map((l) => (typeof l === "string" ? l : l._id))),
        [campaign]
    );

    const { data, isLoading } = useLeads({
        search: debouncedSearch,
        page,
        limit: 10
    });

    const leads = data?.leads || [];
    const pagination = data?.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 };

    const addMoreMutation = useAddMoreLeads();

    const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
    const isManual = campaign?.distributionMode === "manual" && (campaign?.accountIds?.length || 0) > 0;

    const toggleLead = useCallback((id) => {
        setSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
        );
    }, []);

    const accounts = useMemo(() => campaign?.accountIds || [], [campaign]);

    const handleNextOrSubmit = async () => {
        if (selectedIds.length === 0) {
            showToast("Please select at least 1 new lead", "error");
            return;
        }

        if (isManual && step === 1) {
            // Initialize equal split for the newly added leads
            const base = Math.floor(selectedIds.length / accounts.length);
            let rem = selectedIds.length % accounts.length;
            const map = {};
            accounts.forEach((acc) => {
                const id = typeof acc === "string" ? acc : acc._id;
                map[id] = base + (rem > 0 ? 1 : 0);
                if (rem > 0) rem -= 1;
            });
            setExtraAllocations(map);
            setStep(2);
            return;
        }

        try {
            let manualDistribution;
            if (isManual) {
                const existingDist = {};
                (campaign.manualDistribution || []).forEach((d) => {
                    existingDist[String(d.accountId)] = Number(d.leadCount || 0);
                });
                manualDistribution = accounts.map((acc) => {
                    const id = typeof acc === "string" ? acc : acc._id;
                    return {
                        accountId: id,
                        leadCount: (existingDist[String(id)] || 0) + Number(extraAllocations[id] || 0)
                    };
                });
            }

            const res = await addMoreMutation.mutateAsync({
                id: campaign._id,
                leadIds: selectedIds,
                manualDistribution
            });
            showToast(`Added ${res?.addedCount ?? selectedIds.length} lead(s) to campaign`, "success");
            onClose?.();
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to add leads", "error");
        }
    };

    const assignedExtra = useMemo(
        () => Object.values(extraAllocations).reduce((s, n) => s + (Number(n) || 0), 0),
        [extraAllocations]
    );

    const columns = useMemo(
        () => [
            { key: "name", label: "Name", cellClassName: "font-medium text-slate-900" },
            { key: "email", label: "Email" },
            {
                key: "use",
                label: "Select",
                headerClassName: "text-right",
                cellClassName: "text-right",
                render: (lead) => {
                    if (existingLeadSet.has(lead._id)) {
                        return (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                                Already Added
                            </span>
                        );
                    }
                    const isSelected = selectedSet.has(lead._id);
                    return (
                        <button
                            type="button"
                            onClick={() => toggleLead(lead._id)}
                            className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                                isSelected
                                    ? "bg-blue-600 text-white"
                                    : "border border-slate-300 text-slate-700 hover:bg-slate-100"
                            }`}
                        >
                            {isSelected ? "Selected ✓" : "Add"}
                        </button>
                    );
                }
            }
        ],
        [existingLeadSet, selectedSet, toggleLead]
    );

    return (
        <Modal
            open={Boolean(campaign)}
            title={`Add More Leads — ${campaign?.name || ""}`}
            subtitle={`Selected new leads: ${selectedIds.length}`}
            onClose={onClose}
        >
            <div className="p-5 space-y-4">
                {step === 1 ? (
                    <>
                        <SearchInput
                            value={search}
                            onChange={(val) => {
                                setSearch(val);
                                setPage(1);
                            }}
                            placeholder="Search leads by name or email..."
                            className="w-full"
                        />
                        <DataTable
                            columns={columns}
                            data={leads}
                            loading={isLoading}
                            pagination={pagination}
                            onPageChange={setPage}
                            emptyMessage="No leads found."
                        />
                    </>
                ) : (
                    <div className="space-y-3">
                        <p className="text-xs text-slate-600">
                            Allocate the <strong>{selectedIds.length}</strong> new lead(s) across sender accounts
                            (Remaining: <strong>{selectedIds.length - assignedExtra}</strong>):
                        </p>
                        <div className="space-y-2">
                            {accounts.map((acc) => {
                                const id = typeof acc === "string" ? acc : acc._id;
                                const label = typeof acc === "string" ? acc : `${acc.name} (${acc.email})`;
                                return (
                                    <div
                                        key={id}
                                        className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50"
                                    >
                                        <span className="text-xs font-medium text-slate-800 truncate">
                                            {label}
                                        </span>
                                        <input
                                            type="number"
                                            min={0}
                                            value={extraAllocations[id] ?? 0}
                                            onChange={(e) =>
                                                setExtraAllocations((prev) => ({
                                                    ...prev,
                                                    [id]: Math.max(0, Number(e.target.value) || 0)
                                                }))
                                            }
                                            className="w-24 border border-slate-300 rounded-lg px-2.5 py-1 text-xs bg-white text-slate-900"
                                        />
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
                    {step === 2 && (
                        <button
                            type="button"
                            onClick={() => setStep(1)}
                            className="px-3.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                            Back
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-3.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={
                            addMoreMutation.isPending ||
                            selectedIds.length === 0 ||
                            (step === 2 && assignedExtra !== selectedIds.length)
                        }
                        onClick={handleNextOrSubmit}
                        className="px-4 py-1.5 text-xs font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                    >
                        {addMoreMutation.isPending
                            ? "Adding..."
                            : isManual && step === 1
                              ? "Next: Distribute"
                              : `Add ${selectedIds.length} Lead(s)`}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
