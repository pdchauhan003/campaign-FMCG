import {
    keepPreviousData,
    useInfiniteQuery,
    useMutation,
    useQuery,
    useQueryClient
} from "@tanstack/react-query";
import api from "@/api/api";
import { queryKeys } from "./queryKeys";

export function useAccounts(apiBase, params) {
    return useQuery({
        queryKey: queryKeys.accounts.list(apiBase, params),
        queryFn: async ({ signal }) => {
            const res = await api.get(apiBase, { params, signal });
            return {
                accounts: res.data?.data?.accounts || [],
                pagination: res.data?.data?.pagination || {
                    total: 0,
                    page: params.page || 1,
                    limit: params.limit || 10,
                    totalPages: 1
                }
            };
        },
        placeholderData: keepPreviousData
    });
}

export function useAccountLogs(
    apiBase,
    accountId,
    filter = "all",
    enabled = true,
    limit = 10
) {
    return useInfiniteQuery({
        queryKey: queryKeys.accounts.logs(apiBase, accountId, filter),
        initialPageParam: null,
        queryFn: async ({ pageParam, signal }) => {
            const res = await api.get(`${apiBase}/${accountId}/logs`, {
                params: {
                    filter,
                    limit,
                    ...(pageParam ? { cursor: pageParam } : {})
                },
                signal
            });
            const data = res.data?.data;
            return {
                logs: data?.logs || [],
                pagination: data?.pagination || {
                    limit,
                    hasMore: false,
                    nextCursor: null
                },
                counts: data?.counts || null
            };
        },
        getNextPageParam: (lastPage) =>
            lastPage?.pagination?.hasMore ? lastPage.pagination.nextCursor : undefined,
        enabled: Boolean(enabled && accountId),
        staleTime: 10 * 1000
    });
}

export function useVerifyAccount(apiBase) {
    return useMutation({
        mutationFn: async (payload) => {
            const res = await api.post(`${apiBase}/verify`, payload);
            return res.data;
        }
    });
}

export function useCreateAccount(apiBase) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (payload) => {
            const res = await api.post(apiBase, payload);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.accounts.base(apiBase) });
        }
    });
}

export function useBulkImportAccounts(apiBase) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (accounts) => {
            const res = await api.post(`${apiBase}/bulk-import`, { accounts });
            return res.data?.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.accounts.base(apiBase) });
        }
    });
}

export function useUpdateAccountActivity(apiBase) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, activity }) => {
            const res = await api.patch(`${apiBase}/${id}/activity`, { activity });
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.accounts.base(apiBase) });
        }
    });
}

export function useDeleteAccount(apiBase) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id) => {
            const res = await api.delete(`${apiBase}/${id}`);
            return res.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.accounts.base(apiBase) });
        }
    });
}
