import {
    keepPreviousData,
    useInfiniteQuery,
    useMutation,
    useQuery,
    useQueryClient
} from "@tanstack/react-query";
import api from "@/api/api";
import { queryKeys } from "./queryKeys";

export function useLeads(params) {
    return useQuery({
        queryKey: queryKeys.leads.list(params),
        queryFn: async ({ signal }) => {
            const res = await api.get("/leads", { params, signal });
            const data = res.data?.data;
            return {
                leads: data?.leads || [],
                pagination: data?.pagination || {
                    total: 0,
                    page: params.page || 1,
                    limit: params.limit || 10,
                    totalPages: 1
                },
                stats: data?.stats || { totalLeads: 0, byStatus: {}, bySource: {} }
            };
        },
        placeholderData: keepPreviousData
    });
}

export function useInfiniteLeads(params, limit = 10) {
    return useInfiniteQuery({
        queryKey: queryKeys.leads.infinite({ ...params, limit }),
        initialPageParam: null,
        queryFn: async ({ pageParam, signal }) => {
            const res = await api.get("/leads", {
                params: {
                    ...params,
                    mode: "cursor",
                    limit,
                    ...(pageParam ? { cursor: pageParam } : {})
                },
                signal
            });
            const data = res.data?.data;
            return {
                leads: data?.leads || [],
                pagination: data?.pagination || {
                    total: 0,
                    limit,
                    hasMore: false,
                    nextCursor: null
                },
                stats: data?.stats || { totalLeads: 0, byStatus: {}, bySource: {} }
            };
        },
        getNextPageParam: (lastPage) =>
            lastPage?.pagination?.hasMore ? lastPage.pagination.nextCursor : undefined
    });
}

export function useCreateLead() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (payload) => {
            const res = await api.post("/leads", payload);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.leads.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}

export function useImportLeads() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (leads) => {
            const res = await api.post("/leads/bulk-import", { leads });
            return res.data?.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.leads.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}

export function useUpdateLead() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, patch }) => {
            const res = await api.patch(`/leads/${id}`, patch);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.leads.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}

export function useDeleteLead() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id) => {
            const res = await api.delete(`/leads/${id}`);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.leads.all });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
        }
    });
}
