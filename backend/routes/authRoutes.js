import express from "express";
import { z } from "zod";
import {
    register,
    login,
    verifyOtp,
    resendOtp,
    forgotPassword,
    resetPassword,
    getCsrfToken,
    refreshToken,
    authMe,
    logout
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validationMiddleware.js";
import { authLimiter } from "../middleware/rateLimitMiddleware.js";

const router = express.Router();

const registerSchema = z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(128),
    deviceInfo: z.string().trim().max(200).optional()
});

const loginSchema = z.object({
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    password: z.string().min(1, "Password is required"),
    deviceInfo: z.string().trim().max(200).optional()
});

const verifyOtpSchema = z.object({
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    otp: z.string().trim().length(6, "OTP must be 6 digits"),
    deviceInfo: z.string().trim().max(200).optional()
});

const emailOnlySchema = z.object({
    email: z.string().trim().email("Valid email is required").toLowerCase()
});

const resetPasswordSchema = z.object({
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    otp: z.string().trim().length(6, "Reset code must be 6 digits"),
    newPassword: z.string().min(8, "Password must be at least 8 characters").max(128)
});

router.get("/csrf", getCsrfToken);
router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/verify-otp", authLimiter, validate(verifyOtpSchema), verifyOtp);
router.post("/resend-otp", authLimiter, validate(emailOnlySchema), resendOtp);
router.post("/forgot-password", authLimiter, validate(emailOnlySchema), forgotPassword);
router.post("/reset-password", authLimiter, validate(resetPasswordSchema), resetPassword);
router.post("/refresh", authLimiter, refreshToken);
router.get("/me", authenticate, authMe);
router.post("/logout", logout);

export default router;
