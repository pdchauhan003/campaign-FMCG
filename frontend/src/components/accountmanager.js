"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import api from "@/api/api";
import { useAuth } from "@/context/authprovider";
import { useToast } from "@/context/toastprovider";
import DataTable from "@/components/datatable";

export default function AccountManager({ title, apiBase, routeBase }) {
    const { socket } = useAuth();
    const { showToast } = useToast();

    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("all");
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, totalPages: 1 });

    const [openMenuId, setOpenMenuId] = useState(null);
    const [detailAccount, setDetailAccount] = useState(null);
    const [isClosingModal, setIsClosingModal] = useState(false);
    const [logs, setLogs] = useState([]);
    const [logsLoading, setLogsLoading] = useState(false);

    const closeModal = () => {
        setIsClosingModal(true);
        setTimeout(() => {
            setDetailAccount(null);
            setIsClosingModal(false);
        }, 230);
    };

    const abortRef = useRef(null);

    const fetchAccounts = useCallback(async () => {
        if (abortRef.current) {
            abortRef.current.abort();
        }
        const controller = new AbortController();
        abortRef.current = controller;

        setLoading(true);
        try {
            const res = await api.get(apiBase, {
                params: { search, category, page, limit },
                signal: controller.signal
            });
            setAccounts(res.data?.data?.accounts || []);
            setPagination(
                res.data?.data?.pagination || { total: 0, page: 1, limit, totalPages: 1 }
            );
        } catch (err) {
            if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
            showToast(err.response?.data?.message || "Failed to load accounts", "error");
        } finally {
            if (abortRef.current === controller) {
                setLoading(false);
            }
        }
    }, [apiBase, search, category, page, limit, showToast]);

    useEffect(() => {
        const timer = setTimeout(() => {
            fetchAccounts();
        }, 250);
        return () => {
            clearTimeout(timer);
            if (abortRef.current) {
                abortRef.current.abort();
            }
        };
    }, [fetchAccounts]);

    useEffect(() => {
        if (!socket) return;

        const handleHealthUpdate = (payload) => {
            setAccounts((prev) =>
                prev.map((acc) =>
                    acc._id === payload.accountId
                        ? {
                              ...acc,
                              healthScore: payload.healthScore,
                              activity: payload.activity,
                              isCampaignReady: payload.isCampaignReady
                          }
                        : acc
                )
            );
        };

        socket.on("warmup:health", handleHealthUpdate);
        return () => {
            socket.off("warmup:health", handleHealthUpdate);
        };
    }, [socket]);

    const openAccountLogs = async (acc) => {
        setOpenMenuId(null);
        setIsClosingModal(false);
        setDetailAccount(acc);
        setLogs([]);
        setLogsLoading(true);
        try {
            const res = await api.get(`${apiBase}/${acc._id}/logs`);
            setLogs(res.data?.data?.logs || []);
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to load warm-up logs", "error");
        } finally {
            setLogsLoading(false);
        }
    };

    const handleActivity = async (id, activity) => {
        setOpenMenuId(null);
        try {
            await api.patch(`${apiBase}/${id}/activity`, { activity });
            showToast(`Status set to ${activity}`, "success");
            fetchAccounts();
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to update status", "error");
        }
    };

    const handleDelete = async (id) => {
        setOpenMenuId(null);
        try {
            await api.delete(`${apiBase}/${id}`);
            showToast("Account deleted", "success");
            fetchAccounts();
        } catch (err) {
            showToast(err.response?.data?.message || "Failed to delete account", "error");
        }
    };

    const getAccountStatus = (acc) => {
        const health = acc.healthScore ?? 0;
        if (health >= 100) return "completed";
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
                return (
                    <>
                        <button
                            type="button"
                            aria-label="Account actions"
                            onClick={() =>
                                setOpenMenuId(openMenuId === acc._id ? null : acc._id)
                            }
                            className="px-2.5 py-1 text-base leading-none border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                            ⋮
                        </button>

                        {openMenuId === acc._id && (
                            <div className="absolute right-4 top-11 z-20 w-44 bg-white border border-slate-200 rounded-lg shadow-md py-1 text-left origin-top-right animate-dropdown-in">
                                <button
                                    type="button"
                                    onClick={() => openAccountLogs(acc)}
                                    className="block w-full text-left px-3 py-1.5 text-xs text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                                >
                                    View Logs & Details
                                </button>
                                {status === "active" && (
                                    <button
                                        type="button"
                                        onClick={() => handleActivity(acc._id, "pause")}
                                        className="block w-full text-left px-3 py-1.5 text-xs text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                                    >
                                        Pause
                                    </button>
                                )}
                                {status === "pause" && (
                                    <button
                                        type="button"
                                        onClick={() => handleActivity(acc._id, "active")}
                                        className="block w-full text-left px-3 py-1.5 text-xs text-slate-800 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                                    >
                                        Set Active
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => handleDelete(acc._id)}
                                    className="block w-full text-left px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                                >
                                    Delete
                                </button>
                            </div>
                        )}
                    </>
                );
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
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search name or email..."
                        className="w-full sm:w-52 border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                    />

                    <select
                        value={category}
                        onChange={(e) => {
                            setCategory(e.target.value);
                            setPage(1);
                        }}
                        className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white text-slate-900 focus:outline-none focus:border-blue-600 transition-all"
                    >
                        <option value="all">All Categories</option>
                        <option value="gmail">Gmail</option>
                        <option value="microsoft">Microsoft</option>
                        <option value="yahoo">Yahoo</option>
                        <option value="custom">Custom</option>
                    </select>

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

            {/* Account Detail & Warm-up Logs Modal rendered via Portal so it always centers in the viewport */}
            {detailAccount &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        onClick={closeModal}
                        className={`fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-[2px] flex items-center justify-center p-4 ${
                            isClosingModal ? "animate-fade-out" : "animate-fade-in"
                        }`}
                    >
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className={`w-full max-w-3xl h-[78vh] max-h-[620px] bg-white border border-slate-200 rounded-xl shadow-xl p-5 space-y-4 flex flex-col ${
                                isClosingModal ? "animate-modal-out" : "animate-modal-in"
                            }`}
                        >
                            <div className="flex items-center justify-between border-b border-slate-200 pb-3 shrink-0">
                                <div>
                                    <h3 className="text-base font-semibold text-slate-900">
                                        {detailAccount.name} — Warm-up Logs
                                    </h3>
                                    <p className="text-xs text-slate-500">{detailAccount.email}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-3 py-1 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 active:scale-95 transition-all cursor-pointer"
                                >
                                    Close
                                </button>
                            </div>

                            <div className="flex flex-wrap gap-3 text-xs text-slate-700 shrink-0">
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

                            <div className="overflow-y-auto overflow-x-hidden no-scrollbar flex-1 min-h-0">
                                <DataTable
                                    columns={logColumns}
                                    data={logs}
                                    loading={logsLoading}
                                    emptyMessage="No warm-up emails sent or received yet for this account."
                                />
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
