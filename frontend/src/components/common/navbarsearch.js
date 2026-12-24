"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import api from "@/api/api";
import useDebounce from "@/hooks/useDebounce";
import { useFiltersStore } from "@/store/useFiltersStore";
import Tooltip from "@/components/common/tooltip";

const NAV_ITEMS = [
    { label: "Dashboard", sub: "Overview, stats & activity", href: "/", group: "Pages", keywords: ["home", "dashboard", "stats", "analytics"] },
    { label: "Warm-up Account", sub: "Manage sender email accounts", href: "/warmupaccount", group: "Pages", keywords: ["warmup", "account", "sender", "email"] },
    { label: "Warm-up Pool", sub: "Admin warm-up pool mailboxes", href: "/warmuppool", group: "Pages", adminOnly: true, keywords: ["pool", "admin", "warmup"] },
    { label: "Leads", sub: "View & manage contacts", href: "/leads", group: "Pages", keywords: ["leads", "contacts", "prospects"] },
    { label: "Campaigns", sub: "Email outreach campaigns", href: "/campaign", group: "Pages", keywords: ["campaign", "outreach", "email"] },
    { label: "Create Campaign", sub: "Launch a new email campaign", href: "/campaign/create", group: "Quick Actions", keywords: ["new campaign", "create"] },
    { label: "Add Lead", sub: "Create a single lead", href: "/leads/addlead", group: "Quick Actions", keywords: ["add lead", "new lead"] },
    { label: "Import Leads (CSV / Excel)", sub: "Bulk upload leads from sheet", href: "/leads/import", group: "Quick Actions", keywords: ["import", "csv", "excel"] },
    { label: "Add Warm-up Account", sub: "Connect a sender mailbox", href: "/warmupaccount/add", group: "Quick Actions", keywords: ["add account", "smtp"] },
    { label: "Bulk Import Accounts", sub: "Upload accounts via CSV / Excel", href: "/warmupaccount/bulkimport", group: "Quick Actions", keywords: ["bulk", "import", "excel"] }
];

export default function NavbarSearch({ isAdmin = false }) {
    const router = useRouter();
    const inputRef = useRef(null);
    const containerRef = useRef(null);
    const dropdownRef = useRef(null);

    const [query, setQuery] = useState("");
    const [open, setOpen] = useState(false);
    const [dropdownCoords, setDropdownCoords] = useState(null);
    const [activeIdx, setActiveIdx] = useState(0);

    const debouncedQuery = useDebounce(query.trim(), 400);

    const setAccountsFilter = useFiltersStore((s) => s.setAccountsFilter);
    const setLeadsFilter = useFiltersStore((s) => s.setLeadsFilter);
    const setCampaignsFilter = useFiltersStore((s) => s.setCampaignsFilter);

    const updateDropdownPos = useCallback(() => {
        if (!containerRef.current) return;
        const rect = containerRef.current.getBoundingClientRect();
        setDropdownCoords({
            top: rect.bottom + 8,
            left: rect.left,
            width: Math.max(rect.width, 340)
        });
    }, []);

    useEffect(() => {
        const handleShortcut = (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                inputRef.current?.focus();
                setOpen(true);
                updateDropdownPos();
            }
        };
        document.addEventListener("keydown", handleShortcut);
        return () => document.removeEventListener("keydown", handleShortcut);
    }, [updateDropdownPos]);

    useEffect(() => {
        if (!open) return;
        updateDropdownPos();

        const handleOutside = (e) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(e.target) &&
                dropdownRef.current &&
                !dropdownRef.current.contains(e.target)
            ) {
                setOpen(false);
            }
        };

        window.addEventListener("resize", updateDropdownPos);
        document.addEventListener("mousedown", handleOutside);
        return () => {
            window.removeEventListener("resize", updateDropdownPos);
            document.removeEventListener("mousedown", handleOutside);
        };
    }, [open, updateDropdownPos]);

    const { data: liveResults, isFetching } = useQuery({
        queryKey: ["navbar-search", debouncedQuery],
        enabled: open && debouncedQuery.length >= 2,
        staleTime: 20 * 1000,
        queryFn: async ({ signal }) => {
            const [accRes, leadRes, campRes] = await Promise.allSettled([
                api.get("/warmupaccount", { params: { search: debouncedQuery, page: 1, limit: 3 }, signal }),
                api.get("/leads", { params: { search: debouncedQuery, page: 1, limit: 3 }, signal }),
                api.get("/campaigns", { params: { search: debouncedQuery, page: 1, limit: 3 }, signal })
            ]);

            return {
                accounts: accRes.status === "fulfilled" ? accRes.value.data?.data?.accounts || [] : [],
                leads: leadRes.status === "fulfilled" ? leadRes.value.data?.data?.leads || [] : [],
                campaigns: campRes.status === "fulfilled" ? campRes.value.data?.data?.campaigns || [] : []
            };
        }
    });

    const filteredPages = useMemo(() => {
        const q = debouncedQuery.toLowerCase();
        return NAV_ITEMS.filter((item) => {
            if (item.adminOnly && !isAdmin) return false;
            if (!q) return item.group === "Pages";
            return (
                item.label.toLowerCase().includes(q) ||
                item.sub.toLowerCase().includes(q) ||
                item.keywords.some((k) => k.includes(q))
            );
        });
    }, [debouncedQuery, isAdmin]);

    const allResults = useMemo(() => {
        const items = filteredPages.map((p) => ({
            id: `page-${p.href}`,
            type: p.group,
            label: p.label,
            sub: p.sub,
            onSelect: () => router.push(p.href)
        }));

        if (debouncedQuery.length >= 2 && liveResults) {
            liveResults.accounts.forEach((acc) => {
                items.push({
                    id: `acc-${acc._id}`,
                    type: "Warm-up Accounts",
                    label: acc.name,
                    sub: `${acc.email} • Health ${acc.healthScore ?? 0}%`,
                    onSelect: () => {
                        setAccountsFilter({ apiBase: "/warmupaccount", search: acc.email, page: 1 });
                        router.push("/warmupaccount");
                    }
                });
            });

            liveResults.leads.forEach((lead) => {
                items.push({
                    id: `lead-${lead._id}`,
                    type: "Leads",
                    label: lead.name,
                    sub: `${lead.email}${lead.company ? ` • ${lead.company}` : ""}`,
                    onSelect: () => {
                        setLeadsFilter({ search: lead.email, page: 1 });
                        router.push("/leads");
                    }
                });
            });

            liveResults.campaigns.forEach((camp) => {
                items.push({
                    id: `camp-${camp._id}`,
                    type: "Campaigns",
                    label: camp.name,
                    sub: `Status: ${camp.status}`,
                    onSelect: () => {
                        setCampaignsFilter({ search: camp.name, page: 1 });
                        router.push("/campaign");
                    }
                });
            });
        }

        return items;
    }, [
        filteredPages,
        debouncedQuery,
        liveResults,
        router,
        setAccountsFilter,
        setLeadsFilter,
        setCampaignsFilter
    ]);

    const handleSelectItem = useCallback((item) => {
        setOpen(false);
        setQuery("");
        item.onSelect();
    }, []);

    const handleKeyDown = (e) => {
        if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
            setOpen(true);
            return;
        }
        if (e.key === "Escape") {
            setOpen(false);
            inputRef.current?.blur();
            return;
        }
        if (e.key === "ArrowDown") {
            e.preventDefault();
            setActiveIdx((prev) => (allResults.length ? (prev + 1) % allResults.length : 0));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActiveIdx((prev) =>
                allResults.length ? (prev - 1 + allResults.length) % allResults.length : 0
            );
        } else if (e.key === "Enter" && allResults[activeIdx]) {
            e.preventDefault();
            handleSelectItem(allResults[activeIdx]);
        }
    };

    return (
        <div ref={containerRef} className="relative flex-1 max-w-md mx-2 sm:mx-4">
            <div className="relative flex items-center">
                <svg
                    className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <circle cx="11" cy="11" r="8" />
                    <path d="M21 21l-4.35-4.35" />
                </svg>

                <input
                    ref={inputRef}
                    type="text"
                    value={query}
                    onFocus={() => {
                        setOpen(true);
                        updateDropdownPos();
                    }}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setActiveIdx(0);
                        if (!open) setOpen(true);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Search dashboard, leads, accounts, campaigns..."
                    className="w-full border border-slate-200 rounded-full pl-9 pr-16 py-1.5 text-xs sm:text-sm bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-all"
                />

                {query ? (
                    <Tooltip content="Clear search" side="bottom" className="absolute right-2.5 inline-flex">
                        <button
                            type="button"
                            aria-label="Clear global search"
                            onClick={() => {
                                setQuery("");
                                setActiveIdx(0);
                                inputRef.current?.focus();
                            }}
                            className="text-xs text-slate-400 hover:text-slate-700 px-1 cursor-pointer"
                        >
                            ✕
                        </button>
                    </Tooltip>
                ) : (
                    <span className="hidden md:inline-flex items-center px-1.5 py-0.5 text-[10px] font-medium text-slate-400 border border-slate-200 rounded bg-white absolute right-2.5 pointer-events-none">
                        Ctrl K
                    </span>
                )}
            </div>

            {open &&
                dropdownCoords &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        ref={dropdownRef}
                        style={{
                            position: "fixed",
                            top: dropdownCoords.top,
                            left: Math.min(dropdownCoords.left, window.innerWidth - dropdownCoords.width - 12),
                            width: Math.min(dropdownCoords.width, window.innerWidth - 24)
                        }}
                        className="z-[9992] bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden animate-dropdown-in"
                    >
                        <div className="max-h-80 overflow-y-auto no-scrollbar p-1.5 space-y-1">
                            {isFetching && debouncedQuery.length >= 2 && (
                                <p className="px-3 py-1.5 text-[11px] text-slate-400 animate-pulse">
                                    Searching records...
                                </p>
                            )}

                            {allResults.length === 0 ? (
                                <p className="px-3 py-4 text-center text-xs text-slate-500">
                                    No matching pages or records found.
                                </p>
                            ) : (
                                allResults.map((item, idx) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onMouseEnter={() => setActiveIdx(idx)}
                                        onClick={() => handleSelectItem(item)}
                                        className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                                            idx === activeIdx
                                                ? "bg-blue-50 text-blue-700"
                                                : "hover:bg-slate-50 text-slate-800"
                                        }`}
                                    >
                                        <div className="min-w-0">
                                            <p className="text-xs font-medium truncate">{item.label}</p>
                                            <p className="text-[11px] text-slate-500 truncate">{item.sub}</p>
                                        </div>
                                        <span className="shrink-0 text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                            {item.type}
                                        </span>
                                    </button>
                                ))
                            )}
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}
