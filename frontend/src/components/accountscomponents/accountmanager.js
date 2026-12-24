"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/authprovider";
import { useToast } from "@/context/toastprovider";
import { queryKeys } from "@/queries/queryKeys";
import {
    useAccountLogs,
    useAccounts,
    useDeleteAccount,
    useUpdateAccountActivity
} from "@/queries/useAccounts";
import { useFiltersStore } from "@/store/useFiltersStore";
import useDebounce from "@/hooks/useDebounce";
import withAuthGuard from "@/hoc/withAuthGuard";
import DataTable from "@/components/common/datatable";
import AnimatedSelect from "@/components/common/animatedselect";
import ActionMenu from "@/components/common/actionmenu";
import SearchInput from "@/components/common/searchinput";
import ConfirmDialog from "@/components/common/confirmdialog";
import Modal from "@/components/common/modal";

const DEFAULT_ACCOUNT_FILTERS = { search: "", category: "all", page: 1, limit: 10 };

function AccountManager({ title, apiBase, routeBase }) {
    const queryClient = useQueryClient();
    const { socket } = useAuth();
    const { showToast } = useToast();

    const filterState = useFiltersStore(
        (state) => state.accounts[apiBase] || DEFAULT_ACCOUNT_FILTERS
    );
    const setAccountsFilter = useFiltersStore((state) => state.setAccountsFilter);
    const { search, category, page, limit } = filterState;

    const setSearch = useCallback(
        (val) => setAccountsFilter({ apiBase, search: val }),
        [setAccountsFilter, apiBase]
    );
    const setCategory = useCallback(
        (val) => setAccountsFilter({ apiBase, category: val }),
        [setAccountsFilter, apiBase]
    );
    const setPage = useCallback(
        (val) => setAccountsFilter({ apiBase, page: val }),
        [setAccountsFilter, apiBase]
    );
    const setLimit = useCallback(
        (val) => setAccountsFilter({ apiBase, limit: val }),
        [setAccountsFilter, apiBase]
    );

    const debouncedSearch = useDebounce(search.trim(), 450);

    const [detailAccount, setDetailAccount] = useState(null);
    const [isClosingModal, setIsClosingModal] = useState(false);
    const [confirmDeleteAcc, setConfirmDeleteAcc] = useState(null);

    const closeModal = useCallback(() => {
        setIsClosingModal(true);
        setTimeout(() => {
            setDetailAccount(null);
            setIsClosingModal(false);
        }, 230);
    }, []);

    const queryParams = useMemo(
        () => ({ search: debouncedSearch, category, page, limit }),
        [debouncedSearch, category, page, limit]
    );

    const {
        data,
        isLoading: loading,
        isError,
        error
    } = useAccounts(apiBase, queryParams);

    const accounts = data?.accounts || [];
    const pagination = data?.pagination || { total: 0, page: 1, limit, totalPages: 1 };

    useEffect(() => {
        if (isError) {
            showToast(error?.response?.data?.message || "Failed to load accounts", "error");
        }
    }, [isError, error, showToast]);

    const {
        data: logs = [],
        isLoading: logsLoading,
        isError: logsError,
        error: logsErrObj
    } = useAccountLogs(apiBase, detailAccount?._id, Boolean(detailAccount));

    useEffect(() => {
        if (logsError) {
            showToast(logsErrObj?.response?.data?.message || "Failed to load warm-up logs", "error");
        }
    }, [logsError, logsErrObj, showToast]);

    useEffect(() => {
        if (!socket) return;

        const handleHealthUpdate = (payload) => {
            queryClient.setQueriesData(
                { queryKey: queryKeys.accounts.base(apiBase) },
                (old) => {
                    if (!old?.accounts) return old;
                    return {
                        ...old,
                        accounts: old.accounts.map((acc) =>
                            acc._id === payload.accountId
                                ? {
                                      ...acc,
                                      healthScore: payload.healthScore,
                                      activity: payload.activity,
                                      isCampaignReady: payload.isCampaignReady
                                  }
                                : acc
                        )
                    };
                }
            );
        };

        socket.on("warmup:health", handleHealthUpdate);
        return () => {
            socket.off("warmup:health", handleHealthUpdate);
        };
    }, [socket, queryClient, apiBase]);

    const openAccountLogs = useCallback((acc) => {
        setIsClosingModal(false);
        setDetailAccount(acc);
    }, []);

    const activityMutation = useUpdateAccountActivity(apiBase);
    const deleteMutation = useDeleteAccount(apiBase);

    const handleActivity = useCallback(
        async (id, activity) => {
            try {
                await activityMutation.mutateAsync({ id, activity });
                showToast(`Status set to ${activity}`, "success");
            } catch (err) {
                showToast(err.response?.data?.message || "Failed to update status", "error");
            }
        },
        [activityMutation, showToast]
    );

    const handleConfirmDelete = useCallback(async () => {
        if (!confirmDeleteAcc) return;
        try {
            await deleteMutation.mutateAsync(confirmDeleteAcc._id);
            showToast("Account deleted", "success");
            setConfirmDeleteAcc(null);
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to delete account", "error");
        }
    }, [confirmDeleteAcc, deleteMutation, showToast]);

    const getAccountStatus = (acc) => {
        if (acc.activity === "completed") return "active";
        if (acc.activity) return acc.activity;
        const isActive = acc.status !== undefined ? acc.status === "active" : acc.isActive;
        return isActive ? "active" : "pause";
    };

    const columns = [
        {
            key: "number",
            label: "#",
            headerClassName: "w-14",
            cellClassName: "text-slate-500",
            render: (_, index) => (pagination.page - 1) * pagination.limit + index + 1
        },
        {
            key: "name",
            label: "Name",
            cellClassName: "font-medium text-slate-900"
        },
        {
            key: "email",
            label: "Email"
        },
        {
            key: "category",
            label: "Category",
            cellClassName: "capitalize"
        },
        {
            key: "healthScore",
            label: "Health (0-100)",
            render: (acc) => (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                    {acc.healthScore ?? 0} / 100
                </span>
            )
        },
        {
            key: "status",
            label: "Status",
            render: (acc) => (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 capitalize">
                    {getAccountStatus(acc)}
                </span>
            )
        },
        {
            key: "actions",
            label: "Actions",
            headerClassName: "text-right w-20",
            cellClassName: "text-right relative",
            stopPropagation: true,
            render: (acc) => {
                const status = getAccountStatus(acc);
                const items = [
                    {
                        key: "logs",
                        label: "View Logs & Details",
                        onClick: () => openAccountLogs(acc)
                    },
                    ...(status === "active"
                        ? [
                              {
                                  key: "pause",
                                  label: "Pause",
                                  onClick: () => handleActivity(acc._id, "pause")
                              }
                          ]
                        : []),
                    ...(status === "pause"
                        ? [
                              {
                                  key: "active",
                                  label: "Set Active",
                                  onClick: () => handleActivity(acc._id, "active")
                              }
                          ]
                        : []),
                    {
                        key: "delete",
                        label: "Delete",
                        danger: true,
                        onClick: () => setConfirmDeleteAcc(acc)
                    }
                ];
                return <ActionMenu items={items} ariaLabel="Account actions" />;
            }
        }
    ];

    const logColumns = [
        {
            key: "number",
            label: "#",
            cellClassName: "text-slate-500",
            render: (_, i) => i + 1
        },
        {
            key: "direction",
            label: "Type",
            cellClassName: "capitalize font-medium"
        },
        {
            key: "counterpartyEmail",
            label: "Sent / Received Email",
            render: (log) =>
                `${log.direction === "sent" ? "To: " : "From: "}${log.counterpartyEmail || "-"}`
        },
        {
            key: "sentAt",
            label: "Send Time",
            render: (log) => (log.sentAt ? new Date(log.sentAt).toLocaleString() : "-")
        },
        {
            key: "deliveredAt",
            label: "Deliver Time",
            render: (log) =>
                log.deliveredAt ? new Date(log.deliveredAt).toLocaleString() : "-"
        },
        {
            key: "status",
            label: "Status",
            cellClassName: "capitalize"
        }
    ];

    return (
        <div className="space-y-4">
            {/* Header Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                <h2 className="text-lg font-semibold text-slate-900">{title}</h2>

                <div className="flex flex-wrap items-center gap-2">
                    <SearchInput
                        value={search}
                        onChange={(val) => {
                            setSearch(val);
                            setPage(1);
                        }}
                        placeholder="Search name or email..."
                        className="w-full sm:w-52"
                    />

                    <AnimatedSelect
                        value={category}
                        onChange={(e) => {
                            setCategory(e.target.value);
                            setPage(1);
                        }}
                        options={[
                            { value: "all", label: "All Categories" },
                            { value: "gmail", label: "Gmail" },
                            { value: "microsoft", label: "Microsoft" },
                            { value: "yahoo", label: "Yahoo" },
                            { value: "custom", label: "Custom" }
                        ]}
                        className="w-40"
                    />

                    <Link
                        href={`${routeBase}/bulkimport`}
                        className="px-3 py-1.5 text-sm font-medium border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                        Bulk Import
                    </Link>

                    <Link
                        href={`${routeBase}/add`}
                        className="px-3.5 py-1.5 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:scale-[0.98] transition-all"
                    >
                        + Add Account
                    </Link>
                </div>
            </div>

            {/* Reusable Zero-Blink DataTable */}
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
                onRowClick={openAccountLogs}
                emptyMessage="No accounts found."
            />

            <Modal
                open={Boolean(detailAccount)}
                isClosing={isClosingModal}
                title={detailAccount ? `${detailAccount.name} — Warm-up Logs` : ""}
                subtitle={detailAccount?.email}
                onClose={closeModal}
            >
                {detailAccount && (
                    <div className="p-5 space-y-4">
                        <div className="flex flex-wrap gap-3 text-xs text-slate-700">
                            <span className="px-2.5 py-1 rounded-md bg-slate-100 capitalize">
                                Category: {detailAccount.category}
                            </span>
                            <span className="px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 font-medium">
                                Health: {detailAccount.healthScore ?? 0} / 100
                            </span>
                            <span className="px-2.5 py-1 rounded-md bg-slate-100 capitalize">
                                Status: {getAccountStatus(detailAccount)}
                            </span>
                            {detailAccount.dnsHealth && (
                                <span className="px-2.5 py-1 rounded-md bg-slate-100">
                                    DNS: MX {detailAccount.dnsHealth.mx ? "✓" : "✕"} | SPF{" "}
                                    {detailAccount.dnsHealth.spf ? "✓" : "✕"} | DMARC{" "}
                                    {detailAccount.dnsHealth.dmarc ? "✓" : "✕"}
                                </span>
                            )}
                        </div>

                        <DataTable
                            columns={logColumns}
                            data={logs}
                            loading={logsLoading}
                            emptyMessage="No warm-up emails sent or received yet for this account."
                        />
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={Boolean(confirmDeleteAcc)}
                title="Delete Email Account"
                message={`Are you sure you want to delete "${confirmDeleteAcc?.email || ""}"? This action cannot be undone.`}
                confirmLabel="Delete"
                loading={deleteMutation.isPending}
                onConfirm={handleConfirmDelete}
                onCancel={() => setConfirmDeleteAcc(null)}
            />
        </div>
    );
}

export default withAuthGuard(AccountManager);
