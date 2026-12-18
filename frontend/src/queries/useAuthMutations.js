import { useMutation } from "@tanstack/react-query";
import api from "@/api/api";

export function useForgotPassword() {
    return useMutation({
        mutationFn: async (email) => {
            const res = await api.post("/auth/forgot-password", { email });
            return res.data;
        }
    });
}

export function useResetPassword() {
    return useMutation({
        mutationFn: async ({ email, otp, newPassword }) => {
            const res = await api.post("/auth/reset-password", { email, otp, newPassword });
            return res.data;
        }
    });
}
