export function SkeletonBlock({ className = "h-4 w-full rounded" }) {
    return <div className={`skeleton ${className}`} aria-hidden="true" />;
}

export function StatCardsSkeleton({
    count = 5,
    gridClass = "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
}) {
    return (
        <div className={gridClass}>
            {Array.from({ length: count }).map((_, idx) => (
                <div
                    key={idx}
                    className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-2.5"
                >
                    <SkeletonBlock className="h-3 w-24 rounded" />
                    <SkeletonBlock className="h-7 w-16 rounded-md" />
                    <SkeletonBlock className="h-2.5 w-28 rounded" />
                </div>
            ))}
        </div>
    );
}

export function CampaignCardSkeleton({ count = 6 }) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: count }).map((_, idx) => (
                <div
                    key={idx}
                    className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4"
                >
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-2 flex-1">
                            <SkeletonBlock className="h-4 w-3/4 rounded" />
                            <SkeletonBlock className="h-3 w-1/2 rounded" />
                        </div>
                        <SkeletonBlock className="h-6 w-16 rounded-full" />
                    </div>
                    <div className="space-y-2">
                        <div className="flex justify-between">
                            <SkeletonBlock className="h-3 w-20 rounded" />
                            <SkeletonBlock className="h-3 w-10 rounded" />
                        </div>
                        <SkeletonBlock className="h-2 w-full rounded-full" />
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <SkeletonBlock className="h-3 w-24 rounded" />
                        <SkeletonBlock className="h-3 w-16 rounded" />
                    </div>
                </div>
            ))}
        </div>
    );
}

export function FormCardSkeleton() {
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div className="space-y-2">
                        <SkeletonBlock className="h-5 w-48 rounded" />
                        <SkeletonBlock className="h-3 w-64 rounded" />
                    </div>
                    <SkeletonBlock className="h-8 w-24 rounded-lg" />
                </div>
                <div className="space-y-4">
                    {Array.from({ length: 4 }).map((_, idx) => (
                        <div key={idx} className="space-y-2">
                            <SkeletonBlock className="h-3.5 w-28 rounded" />
                            <SkeletonBlock className="h-10 w-full rounded-lg" />
                        </div>
                    ))}
                </div>
                <div className="flex justify-end gap-3 pt-2">
                    <SkeletonBlock className="h-9 w-24 rounded-lg" />
                    <SkeletonBlock className="h-9 w-32 rounded-lg" />
                </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3 h-fit">
                <SkeletonBlock className="h-4 w-32 rounded" />
                <SkeletonBlock className="h-16 w-full rounded-lg" />
                <SkeletonBlock className="h-16 w-full rounded-lg" />
                <SkeletonBlock className="h-16 w-full rounded-lg" />
            </div>
        </div>
    );
}

export function TableBoxSkeleton({ rows = 6, cols = 5 }) {
    return (
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center gap-4">
                {Array.from({ length: cols }).map((_, idx) => (
                    <SkeletonBlock key={idx} className="h-3.5 flex-1 rounded" />
                ))}
            </div>
            <div className="divide-y divide-slate-200">
                {Array.from({ length: rows }).map((_, r) => (
                    <div key={r} className="px-4 py-3.5 flex items-center gap-4">
                        {Array.from({ length: cols }).map((_, c) => (
                            <SkeletonBlock key={c} className="h-3.5 flex-1 rounded" />
                        ))}
                    </div>
                ))}
            </div>
        </div>
    );
}

export function DashboardSkeleton() {
    return (
        <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-2">
                    <SkeletonBlock className="h-6 w-56 rounded" />
                    <SkeletonBlock className="h-3.5 w-80 rounded" />
                </div>
                <SkeletonBlock className="h-9 w-36 rounded-full" />
            </div>

            <StatCardsSkeleton count={5} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="space-y-1.5">
                            <SkeletonBlock className="h-4 w-40 rounded" />
                            <SkeletonBlock className="h-3 w-56 rounded" />
                        </div>
                        <SkeletonBlock className="h-8 w-36 rounded-full" />
                    </div>
                    <div className="h-52 flex items-end gap-3 pt-4">
                        {Array.from({ length: 10 }).map((_, idx) => (
                            <SkeletonBlock
                                key={idx}
                                className="flex-1 rounded-t-md"
                            />
                        ))}
                    </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                    <SkeletonBlock className="h-4 w-36 rounded" />
                    {Array.from({ length: 4 }).map((_, idx) => (
                        <div
                            key={idx}
                            className="p-3 rounded-lg border border-slate-100 space-y-2"
                        >
                            <div className="flex justify-between">
                                <SkeletonBlock className="h-3.5 w-32 rounded" />
                                <SkeletonBlock className="h-4 w-14 rounded-full" />
                            </div>
                            <SkeletonBlock className="h-2.5 w-24 rounded" />
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export function PageSkeleton({ variant = "default" }) {
    if (variant === "dashboard") return <DashboardSkeleton />;
    if (variant === "cards") {
        return (
            <div className="space-y-5">
                <StatCardsSkeleton
                    count={7}
                    gridClass="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3"
                />
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap gap-3">
                    <SkeletonBlock className="h-9 flex-1 min-w-[200px] rounded-lg" />
                    <SkeletonBlock className="h-9 w-36 rounded-lg" />
                    <SkeletonBlock className="h-9 w-36 rounded-lg" />
                </div>
                <CampaignCardSkeleton count={6} />
            </div>
        );
    }
    if (variant === "table") {
        return (
            <div className="space-y-5">
                <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                    <SkeletonBlock className="h-9 w-64 rounded-lg" />
                    <div className="flex gap-2">
                        <SkeletonBlock className="h-9 w-28 rounded-lg" />
                        <SkeletonBlock className="h-9 w-28 rounded-lg" />
                    </div>
                </div>
                <TableBoxSkeleton rows={6} cols={5} />
            </div>
        );
    }
    if (variant === "form" || variant === "wizard") {
        return (
            <div className="space-y-5">
                {variant === "wizard" && (
                    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs flex items-center justify-between gap-3">
                        {Array.from({ length: 7 }).map((_, idx) => (
                            <SkeletonBlock key={idx} className="h-7 flex-1 rounded-full" />
                        ))}
                    </div>
                )}
                <FormCardSkeleton />
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                <SkeletonBlock className="h-5 w-48 rounded" />
                <SkeletonBlock className="h-3.5 w-72 rounded" />
            </div>
            <TableBoxSkeleton rows={5} cols={4} />
        </div>
    );
}

export function AppShellSkeleton() {
    return (
        <div className="h-screen overflow-hidden flex bg-[#e8eaef] bg-app-canvas">
            {/* Sidebar Skeleton */}
            <aside className="hidden md:flex w-60 bg-white border-r border-slate-200 flex-col justify-between shrink-0 p-3.5">
                <div className="space-y-5">
                    <div className="h-10 flex items-center justify-between border-b border-slate-200 pb-3">
                        <SkeletonBlock className="h-4 w-28 rounded" />
                        <SkeletonBlock className="h-7 w-7 rounded-lg" />
                    </div>
                    <div className="space-y-2.5">
                        {Array.from({ length: 5 }).map((_, idx) => (
                            <SkeletonBlock key={idx} className="h-10 w-full rounded-xl" />
                        ))}
                    </div>
                </div>
                <div className="pt-3 border-t border-slate-200 space-y-2">
                    <SkeletonBlock className="h-9 w-full rounded-lg" />
                </div>
            </aside>

            {/* Main Content Skeleton */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between shrink-0">
                    <SkeletonBlock className="h-4 w-36 rounded" />
                    <div className="flex items-center gap-3">
                        <SkeletonBlock className="h-8 w-8 rounded-full" />
                        <SkeletonBlock className="h-8 w-24 rounded-full" />
                    </div>
                </header>
                <main className="flex-1 overflow-y-auto p-6">
                    <DashboardSkeleton />
                </main>
            </div>
        </div>
    );
}
