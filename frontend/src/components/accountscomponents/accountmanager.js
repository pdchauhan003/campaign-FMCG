"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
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
import Tooltip from "@/components/common/tooltip";
import { SkeletonBlock } from "@/components/common/skeletons";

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
    const [logFilter, setLogFilter] = useState("all");
    const [confirmDeleteAcc, setConfirmDeleteAcc] = useState(null);
    const modalBodyRef = useRef(null);
    const loadMoreLogsRef = useRef(null);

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
        data: logsData,
        isLoading: logsLoading,
        isFetchingNextPage: logsFetchingNext,
        hasNextPage: logsHasMore,
        fetchNextPage: fetchNextLogsPage,
        isError: logsError,
        error: logsErrObj
    } = useAccountLogs(apiBase, detailAccount?._id, logFilter, Boolean(detailAccount), 10);

    const handleLoadMoreLogs = useCallback(() => {
        if (logsHasMore && !logsFetchingNext) {
            fetchNextLogsPage();
        }
    }, [logsHasMore, logsFetchingNext, fetchNextLogsPage]);

    useEffect(() => {
        const el = loadMoreLogsRef.current;
        if (!detailAccount || !el || !logsHasMore || logsFetchingNext) return;

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0]?.isIntersecting) {
                    handleLoadMoreLogs();
                }
            },
            {
                root: modalBodyRef.current || null,
                rootMargin: "160px"
            }
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [detailAccount, logsHasMore, logsFetchingNext, handleLoadMoreLogs]);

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
        setLogFilter("all");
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

    const logs = useMemo(
        () =>
            (logsData?.pages || []).flatMap((p) =>
                (p.logs || []).map((log) => ({
                    ...log,
                    sentLabel: log.sentAt ? new Date(log.sentAt).toLocaleString() : "—",
                    deliveredLabel: log.deliveredAt
                        ? new Date(log.deliveredAt).toLocaleString()
                        : "—"
                }))
            ),
        [logsData?.pages]
    );

    const logVirtualizer = useVirtualizer({
        count: logs.length,
        getScrollElement: () => modalBodyRef.current,
        estimateSize: () => 112,
        overscan: 6,
        enabled: Boolean(detailAccount) && logs.length > 0
    });

    const virtualLogs = logVirtualizer.getVirtualItems();

    const logCounts = logsData?.pages?.[0]?.counts || {
        all: logs.length,
        sent: 0,
        received: 0,
        failed: 0
    };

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
                title={detailAccount ? `${detailAccount.name} — Warm-up Activity` : ""}
                subtitle={detailAccount?.email}
                onClose={closeModal}
                maxWidthClass="max-w-4xl"
                bodyRef={modalBodyRef}
                onScrollEnd={handleLoadMoreLogs}
            >
                {detailAccount && (
                    <div className="p-5 space-y-5">
                        {/* Modern Animated Health & DNS Summary Bar */}
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 font-medium text-slate-700 capitalize">
                                        {detailAccount.category}
                                    </span>
                                    <span
                                        className={`px-2.5 py-1 rounded-full font-medium capitalize ${
                                            getAccountStatus(detailAccount) === "active"
                                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                : "bg-amber-50 text-amber-700 border border-amber-200"
                                        }`}
                                    >
                                        {getAccountStatus(detailAccount)}
                                    </span>
                                    {detailAccount.dnsHealth && (
                                        <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-700">
                                            MX {detailAccount.dnsHealth.mx ? "✓" : "✕"} · SPF{" "}
                                            {detailAccount.dnsHealth.spf ? "✓" : "✕"} · DMARC{" "}
                                            {detailAccount.dnsHealth.dmarc ? "✓" : "✕"}
                                        </span>
                                    )}
                                </div>
                                <span className="text-sm font-semibold text-blue-600">
                                    Health: {detailAccount.healthScore ?? 0} / 100
                                </span>
                            </div>

                            <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                                <div
                                    style={{ width: `${Math.min(100, detailAccount.healthScore ?? 0)}%` }}
                                    className="h-full rounded-full bg-blue-600 transition-all duration-700 ease-out"
                                />
                            </div>
                        </div>

                        {/* Filter Pills */}
                        <div className="flex flex-wrap items-center gap-2">
                            {[
                                { key: "all", label: `All (${logCounts.all})` },
                                { key: "sent", label: `Sent (${logCounts.sent})` },
                                { key: "received", label: `Received (${logCounts.received})` },
                                { key: "failed", label: `Failed (${logCounts.failed})` }
                            ].map((tab) => (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => setLogFilter(tab.key)}
                                    className={`px-3 py-1 rounded-full text-xs font-medium transition-all cursor-pointer ${
                                        logFilter === tab.key
                                            ? "bg-blue-600 text-white shadow-xs"
                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                    }`}
                                >
                                    {tab.label}
                                </button>
                            ))}
                        </div>

                        {/* Animated Timeline Cards */}
                        {logsLoading ? (
                            <div className="space-y-3">
                                {Array.from({ length: 4 }).map((_, idx) => (
                                    <div
                                        key={idx}
                                        className="border border-slate-200 rounded-xl p-4 space-y-2.5 bg-white"
                                    >
                                        <div className="flex justify-between">
                                            <SkeletonBlock className="h-4 w-56 rounded" />
                                            <SkeletonBlock className="h-5 w-16 rounded-full" />
                                        </div>
                                        <SkeletonBlock className="h-3 w-40 rounded" />
                                    </div>
                                ))}
                            </div>
                        ) : logs.length === 0 ? (
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                                No warm-up activity found for this filter.
                            </div>
                        ) : (
                            <div
                                style={{ height: `${logVirtualizer.getTotalSize()}px` }}
                                className="relative w-full"
                            >
                                {virtualLogs.map((virtualRow) => {
                                    const log = logs[virtualRow.index];
                                    const isFailed =
                                        log.status === "failed" || log.status === "bounced";
                                    const isSent = log.direction === "sent";
                                    return (
                                        <div
                                            key={log._id || virtualRow.index}
                                            data-index={virtualRow.index}
                                            ref={logVirtualizer.measureElement}
                                            style={{
                                                transform: `translateY(${virtualRow.start}px)`
                                            }}
                                            className="absolute top-0 left-0 w-full pb-2.5"
                                        >
                                            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 hover:border-blue-300 transition-colors duration-150">
                                                <div className="flex flex-wrap items-start justify-between gap-3">
                                                    <div className="flex items-start gap-3 min-w-0">
                                                        <span
                                                            className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold ${
                                                                isFailed
                                                                    ? "bg-red-50 text-red-600"
                                                                    : isSent
                                                                      ? "bg-blue-50 text-blue-600"
                                                                      : "bg-emerald-50 text-emerald-600"
                                                            }`}
                                                        >
                                                            {isSent ? "↗" : "↙"}
                                                        </span>
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-medium text-slate-900 truncate">
                                                                {isSent ? "To: " : "From: "}
                                                                {log.counterpartyEmail}
                                                            </p>
                                                            {log.subject && (
                                                                <p className="text-xs text-slate-500 truncate mt-0.5">
                                                                    {log.subject}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <span
                                                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize shrink-0 ${
                                                            isFailed
                                                                ? "bg-red-50 text-red-700 border border-red-200"
                                                                : log.status === "replied"
                                                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                                  : "bg-blue-50 text-blue-700 border border-blue-200"
                                                        }`}
                                                    >
                                                        {log.status}
                                                    </span>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 pl-11">
                                                    <span>Sent: {log.sentLabel}</span>
                                                    <span>Delivered: {log.deliveredLabel}</span>
                                                </div>

                                                {log.errorMessage && (
                                                    <div className="ml-11 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 break-words">
                                                        <strong>Reason:</strong> {log.errorMessage}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {logs.length > 0 && (
                            <div ref={loadMoreLogsRef} className="pt-2 flex justify-center">
                                {logsFetchingNext ? (
                                    <div className="w-full border border-slate-200 rounded-xl p-4 space-y-2.5 bg-white">
                                        <div className="flex justify-between">
                                            <SkeletonBlock className="h-4 w-56 rounded" />
                                            <SkeletonBlock className="h-5 w-16 rounded-full" />
                                        </div>
                                        <SkeletonBlock className="h-3 w-40 rounded" />
                                    </div>
                                ) : !logsHasMore ? (
                                    <p className="text-xs text-slate-400">
                                        Showing all {logs.length} activity log(s)
                                    </p>
                                ) : null}
                            </div>
                        )}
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
