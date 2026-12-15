import express from "express";
import { z } from "zod";
import {
    register,
    login,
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

router.post("/register", authLimiter, validate(registerSchema), register);
router.post("/login", authLimiter, validate(loginSchema), login);
router.post("/refresh", authLimiter, refreshToken);
router.get("/me", authenticate, authMe);
router.post("/logout", authenticate, logout);

export default router;
