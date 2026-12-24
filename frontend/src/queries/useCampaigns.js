import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "@/api/api";
import { queryKeys } from "./queryKeys";

export function useCampaigns(params) {
    return useQuery({
        queryKey: queryKeys.campaigns.list(params),
        queryFn: async ({ signal }) => {
            const res = await api.get("/campaigns", { params, signal });
            const data = res.data?.data;
            return {
                campaigns: data?.campaigns || [],
                pagination: data?.pagination || {
                    total: 0,
                    page: params.page || 1,
                    limit: params.limit || 12,
                    totalPages: 1
                },
                stats: data?.stats || { totalCampaigns: 0, byStatus: {} }
            };
        },
        placeholderData: keepPreviousData
    });
}

export function useCampaign(id) {
    return useQuery({
        queryKey: queryKeys.campaigns.detail(id),
        queryFn: async ({ signal }) => {
            const res = await api.get(`/campaigns/${id}`, { signal });
            return res.data?.data?.campaign || null;
        },
        enabled: Boolean(id)
    });
}

export function useCreateCampaign() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (payload) => {
            const res = await api.post("/campaigns", payload);
            return res.data?.data?.campaign;
        },
        onSuccess: (campaign) => {
            if (campaign?._id) {
                queryClient.setQueryData(queryKeys.campaigns.detail(campaign._id), campaign);
            }
            queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}

export function useUpdateCampaign(id) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (payload) => {
            const res = await api.patch(`/campaigns/${id}`, payload);
            return res.data?.data?.campaign;
        },
        onSuccess: (campaign) => {
            if (campaign?._id) {
                queryClient.setQueryData(queryKeys.campaigns.detail(campaign._id), campaign);
            } else if (id) {
                queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.detail(id) });
            }
            queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}

export function useUpdateCampaignStatus() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, status }) => {
            const res = await api.patch(`/campaigns/${id}/status`, { status });
            return res.data;
        },
        onSuccess: (_, { id }) => {
            if (id) {
                queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.detail(id) });
            }
            queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}

export function useDeleteCampaign() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id) => {
            const res = await api.delete(`/campaigns/${id}`);
            return res.data;
        },
        onSuccess: (_, id) => {
            if (id) {
                queryClient.removeQueries({ queryKey: queryKeys.campaigns.detail(id) });
            }
            queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}

export function useLaunchCampaign(id) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async () => {
            const res = await api.post(`/campaigns/${id}/launch`);
            return res.data;
        },
        onSuccess: () => {
            if (id) {
                queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.detail(id) });
            }
            queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}

export function useCopyCampaign() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id) => {
            const res = await api.post(`/campaigns/${id}/copy`);
            return res.data?.data?.campaign;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}

export function useAddMoreLeads() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, leadIds, manualDistribution }) => {
            const res = await api.post(`/campaigns/${id}/leads`, {
                leadIds,
                ...(manualDistribution ? { manualDistribution } : {})
            });
            return res.data?.data;
        },
        onSuccess: (_, { id }) => {
            if (id) {
                queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.detail(id) });
            }
            queryClient.invalidateQueries({ queryKey: queryKeys.campaigns.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}
