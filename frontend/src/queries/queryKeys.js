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
        logs: (apiBase, id) => ["accounts", apiBase, "logs", id]
    },
    leads: {
        all: ["leads"],
        list: (params) => ["leads", "list", params]
    },
    campaigns: {
        all: ["campaigns"],
        list: (params) => ["campaigns", "list", params],
        detail: (id) => ["campaigns", "detail", id]
    }
};
