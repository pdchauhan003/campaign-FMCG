import { keepPreviousData, useQuery } from "@tanstack/react-query";
import api from "@/api/api";
import { queryKeys } from "./queryKeys";

export const DEFAULT_DASHBOARD_STATS = {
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
};

export function useDashboardStats(range) {
    return useQuery({
        queryKey: queryKeys.dashboard.stats(range),
        queryFn: async ({ signal }) => {
            const res = await api.get("/dashboard/stats", { params: { range }, signal });
            return res.data?.data || DEFAULT_DASHBOARD_STATS;
        },
        placeholderData: keepPreviousData
    });
}
