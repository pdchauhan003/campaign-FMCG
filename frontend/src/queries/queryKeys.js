export const queryKeys = {
    auth: {
        me: ["auth", "me"]
    },
    dashboard: {
        all: ["dashboard"],
        stats: (range) => ["dashboard", "stats", range]
    },
    accounts: {
        all: ["accounts"],
        base: (apiBase) => ["accounts", apiBase],
        list: (apiBase, params) => ["accounts", apiBase, "list", params],
        logs: (apiBase, id, filter = "all") => ["accounts", apiBase, "logs", id, filter]
    },
    leads: {
        all: ["leads"],
        list: (params) => ["leads", "list", params],
        infinite: (params) => ["leads", "infinite", params]
    },
    campaigns: {
        all: ["campaigns"],
        list: (params) => ["campaigns", "list", params],
        detail: (id) => ["campaigns", "detail", id]
    }
};
