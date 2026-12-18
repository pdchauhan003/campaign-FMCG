import { z } from "zod";

export const loginSchema = z.object({
    email: z.string().trim().email("Please enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters")
});

export const registerSchema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    email: z.string().trim().email("Please enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters")
});

export const verifyOtpSchema = z.object({
    email: z.string().trim().email("Please enter a valid email address"),
    otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits")
});

export const forgotPasswordRequestSchema = z.object({
    email: z.string().trim().email("Please enter a valid email address")
});

export const resetPasswordSchema = z.object({
    email: z.string().trim().email("Please enter a valid email address"),
    otp: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
    newPassword: z.string().min(8, "Password must be at least 8 characters")
});

export const addAccountSchema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters"),
    email: z.string().trim().email("Please enter a valid email address"),
    appPassword: z.string().min(4, "App password is required"),
    category: z.string().min(1, "Category is required")
});

export const addLeadSchema = z.object({
    name: z.string().trim().min(2, "Full name is required"),
    phone: z.string().trim().optional().or(z.literal("")),
    email: z.string().trim().email("Please enter a valid email address"),
    company: z.string().trim().optional().or(z.literal("")),
    country: z.string().trim().optional().or(z.literal("")),
    industry: z.string().optional().or(z.literal("")),
    source: z.string().min(1, "Lead source is required"),
    status: z.string().min(1, "Lead status is required"),
    description: z.string().optional().or(z.literal(""))
});

export const campaignConfigSchema = z.object({
    name: z.string().trim().min(2, "Campaign Name is required"),
    category: z.string().min(1, "Category is required"),
    campaignType: z.string().min(1, "Campaign type is required"),
    description: z.string().optional().or(z.literal(""))
});
