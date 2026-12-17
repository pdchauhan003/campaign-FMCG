import crypto from "node:crypto";
import User from "../models/mongodb/User.js";
import Session from "../models/mongodb/Session.js";
import { redisClient } from "../config/redisConnection.js";
import {
    signAccessToken,
    signRefreshToken,
    verifyAccessToken,
    verifyRefreshToken
} from "../assets/security/jwt.js";
import { hashToken } from "../assets/security/encryption.js";
import { setAuthCookies, clearAuthCookies, setCsrfCookie } from "../assets/security/cookies.js";
import { ApiError, sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { sendEmail } from "../utils/sendEmail.js";

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const OTP_TTL_SECONDS = 10 * 60; // 10 minutes
const MAX_OTP_ATTEMPTS = 5;
const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const devCodeFallback = new Map();

const generateAndStoreCode = async (prefix, email, name = "User", subject = "Your 6-Digit Verification Code") => {
    const code = String(crypto.randomInt(100000, 1000000));
    const codeHash = hashToken(code);

    if (redisClient?.isReady) {
        await redisClient.set(`${prefix}:${email}`, codeHash, { EX: OTP_TTL_SECONDS });
        await redisClient.del(`${prefix}:attempts:${email}`);
    } else {
        devCodeFallback.set(`${prefix}:${email}`, {
            codeHash,
            attempts: 0,
            expiresAt: Date.now() + OTP_TTL_SECONDS * 1000
        });
    }

    await sendEmail({
        to: email,
        subject,
        text: `Hi ${name}, your 6-digit code is ${code}. It expires in 10 minutes.`,
        html: `<p>Hi ${name},</p><p>Your 6-digit code is: <strong>${code}</strong></p><p>This code expires in 10 minutes.</p>`
    });

    if (process.env.NODE_ENV !== "production") {
        console.log(`[${prefix.toUpperCase()}] ${email} -> ${code}`);
    }

    return code;
};

const verifyAndConsumeCode = async (prefix, email, candidateCode) => {
    const key = `${prefix}:${email}`;
    const attemptsKey = `${prefix}:attempts:${email}`;

    if (redisClient?.isReady) {
        const storedHash = await redisClient.get(key);
        if (!storedHash) {
            throw new ApiError(400, "Invalid or expired code");
        }

        if (storedHash !== hashToken(candidateCode)) {
            const attempts = await redisClient.incr(attemptsKey);
            await redisClient.expire(attemptsKey, OTP_TTL_SECONDS);

            if (attempts >= MAX_OTP_ATTEMPTS) {
                await redisClient.del(key);
                await redisClient.del(attemptsKey);
                throw new ApiError(429, "Too many invalid attempts. Please request a new code.");
            }
            throw new ApiError(400, `Invalid code. ${MAX_OTP_ATTEMPTS - attempts} attempt(s) remaining.`);
        }

        await redisClient.del(key);
        await redisClient.del(attemptsKey);
        return;
    }

    const entry = devCodeFallback.get(key);
    if (!entry || entry.expiresAt <= Date.now()) {
        devCodeFallback.delete(key);
        throw new ApiError(400, "Invalid or expired code");
    }

    if (entry.codeHash !== hashToken(candidateCode)) {
        entry.attempts += 1;
        if (entry.attempts >= MAX_OTP_ATTEMPTS) {
            devCodeFallback.delete(key);
            throw new ApiError(429, "Too many invalid attempts. Please request a new code.");
        }
        throw new ApiError(400, `Invalid code. ${MAX_OTP_ATTEMPTS - entry.attempts} attempt(s) remaining.`);
    }

    devCodeFallback.delete(key);
};

const sanitizeUser = (user) => ({
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isEmailVerified: user.isEmailVerified,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt
});

/**
 * Start a new login session for this device, sign out older devices,
 * save the active device in Redis, and set login cookies.
 */
const issueDeviceSession = async (req, res, user, deviceInfo) => {
    const sessionId = crypto.randomUUID();

    // Sign out any older devices for this user
    await Session.updateMany(
        { userId: user._id, isActive: true },
        { $set: { isActive: false } }
    );

    const accessToken = signAccessToken({
        userId: user._id,
        role: user.role,
        sessionId
    });

    const refreshToken = signRefreshToken({
        userId: user._id,
        role: user.role,
        sessionId
    });

    await Session.create({
        userId: user._id,
        sessionId,
        refreshTokenHash: hashToken(refreshToken),
        deviceInfo: deviceInfo || req.headers["user-agent"] || "unknown",
        ipAddress: req.ip,
        isActive: true,
        expiresAt: new Date(Date.now() + SESSION_TTL_SECONDS * 1000)
    });

    user.activeSessionId = sessionId;
    user.lastLoginAt = new Date();
    user.lastLoginDevice = deviceInfo || req.headers["user-agent"] || "unknown";
    await user.save();

    if (redisClient?.isReady) {
        await redisClient.set(`session:active:${user._id}`, sessionId, {
            EX: SESSION_TTL_SECONDS
        });
    }

    setAuthCookies(res, { accessToken, refreshToken });

    return { accessToken, refreshToken, sessionId };
};

/**
 * POST /api/auth/register
 */
export const register = asyncHandler(async (req, res) => {
    const { name, email, password, deviceInfo } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
        throw new ApiError(409, "An account with this email already exists");
    }

    const user = await User.create({
        name,
        email,
        password,
        role: "user",
        isEmailVerified: false
    });

    await generateAndStoreCode("otp", user.email, user.name, "Your 6-Digit Verification Code");

    return sendSuccess(res, 201, "Account registered successfully. 6-digit OTP sent to your email.", {
        user: sanitizeUser(user),
        requiresOtpVerification: true
    });
});

/**
 * POST /api/auth/verify-otp
 */
export const verifyOtp = asyncHandler(async (req, res) => {
    const { email, otp } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        throw new ApiError(404, "Account not found");
    }

    await verifyAndConsumeCode("otp", email, otp);

    user.isEmailVerified = true;
    await user.save();

    return sendSuccess(res, 200, "Email verified successfully. Please login.", {
        user: sanitizeUser(user)
    });
});

/**
 * POST /api/auth/resend-otp
 */
export const resendOtp = asyncHandler(async (req, res) => {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
        throw new ApiError(404, "Account not found");
    }

    if (user.isEmailVerified) {
        return sendSuccess(res, 200, "Email is already verified");
    }

    await generateAndStoreCode("otp", user.email, user.name, "Your 6-Digit Verification Code");

    return sendSuccess(res, 200, "A new 6-digit OTP has been sent to your email");
});

/**
 * POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
    const { email, password, deviceInfo } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
        throw new ApiError(401, "Invalid email or password");
    }

    if (user.isSuspended) {
        throw new ApiError(403, "Your account is suspended. Contact support.");
    }

    if (user.lockUntil && user.lockUntil > new Date()) {
        const minutesLeft = Math.ceil((user.lockUntil.getTime() - Date.now()) / 60000);
        throw new ApiError(423, `Account temporarily locked. Try again in ${minutesLeft} minute(s).`);
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
        user.failedLoginAttempts = (user.failedLoginAttempts || 0) + 1;

        if (user.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
            user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
            await user.save();
            throw new ApiError(423, "Too many failed login attempts. Account locked for 15 minutes.");
        }

        await user.save();
        throw new ApiError(401, "Invalid email or password");
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;

    if (!user.isEmailVerified) {
        await user.save();
        await generateAndStoreCode("otp", user.email, user.name, "Your 6-Digit Verification Code");
        throw new ApiError(403, "Email not verified. A 6-digit OTP has been sent to your email.");
    }

    const { accessToken, refreshToken, sessionId } = await issueDeviceSession(
        req,
        res,
        user,
        deviceInfo
    );

    return sendSuccess(res, 200, "Logged in successfully", {
        user: sanitizeUser(user),
        sessionId,
        accessToken,
        refreshToken
    });
});

/**
 * POST /api/auth/forgot-password
 */
export const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (user && !user.isSuspended) {
        await generateAndStoreCode("reset", user.email, user.name, "Password Reset Code");
    }

    return sendSuccess(
        res,
        200,
        "If an account exists for this email, a 6-digit reset code has been sent."
    );
});

/**
 * POST /api/auth/reset-password
 */
export const resetPassword = asyncHandler(async (req, res) => {
    const { email, otp, newPassword } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
        throw new ApiError(400, "Invalid or expired reset request");
    }

    await verifyAndConsumeCode("reset", email, otp);

    user.password = newPassword;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.activeSessionId = null;
    await user.save();

    await Session.updateMany({ userId: user._id, isActive: true }, { $set: { isActive: false } });
    if (redisClient?.isReady) {
        await redisClient.del(`session:active:${user._id}`);
    }
    clearAuthCookies(res);

    return sendSuccess(res, 200, "Password reset successfully. Please login.");
});

/**
 * GET /api/auth/csrf
 */
export const getCsrfToken = asyncHandler(async (req, res) => {
    const csrfToken = setCsrfCookie(res);
    return sendSuccess(res, 200, "CSRF token issued", { csrfToken });
});

/**
 * POST /api/auth/refresh
 * Create a fresh access token and reject old-device sessions.
 */
export const refreshToken = asyncHandler(async (req, res) => {
    const incomingToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!incomingToken) {
        throw new ApiError(401, "Refresh token is required");
    }

    let decoded;
    try {
        decoded = verifyRefreshToken(incomingToken);
    } catch {
        clearAuthCookies(res);
        throw new ApiError(401, "Invalid or expired refresh token");
    }

    const user = await User.findById(decoded.sub);
    if (!user || user.isSuspended) {
        clearAuthCookies(res);
        throw new ApiError(401, "Account unavailable or suspended");
    }

    if (!user.activeSessionId || user.activeSessionId !== decoded.sessionId) {
        clearAuthCookies(res);
        throw new ApiError(401, "Session closed because account logged in on another device");
    }

    const session = await Session.findOne({
        userId: user._id,
        sessionId: decoded.sessionId,
        isActive: true
    });

    if (!session || session.refreshTokenHash !== hashToken(incomingToken)) {
        // If a reused or old token is detected, sign out the active session for safety
        if (session) {
            session.isActive = false;
            await session.save();
        }
        user.activeSessionId = null;
        await user.save();
        if (redisClient?.isReady) {
            await redisClient.del(`session:active:${user._id}`);
        }
        clearAuthCookies(res);
        throw new ApiError(401, "Refresh token revoked. Please login again.");
    }

    const newAccessToken = signAccessToken({
        userId: user._id,
        role: user.role,
        sessionId: session.sessionId
    });

    const newRefreshToken = signRefreshToken({
        userId: user._id,
        role: user.role,
        sessionId: session.sessionId
    });

    session.refreshTokenHash = hashToken(newRefreshToken);
    session.expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
    await session.save();

    if (redisClient?.isReady) {
        await redisClient.set(`session:active:${user._id}`, session.sessionId, {
            EX: SESSION_TTL_SECONDS
        });
    }

    setAuthCookies(res, {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
    });

    return sendSuccess(res, 200, "Tokens refreshed successfully", {
        sessionId: session.sessionId,
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
    });
});

/**
 * GET /api/auth/me
 */
export const authMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    return sendSuccess(res, 200, "Authenticated user fetched", {
        user: sanitizeUser(user),
        sessionId: req.user.sessionId
    });
});

/**
 * POST /api/auth/logout
 */
export const logout = asyncHandler(async (req, res) => {
    let userId = req.user?._id;
    let sessionId = req.user?.sessionId;

    if (!userId) {
        const bearer = req.headers.authorization?.startsWith("Bearer ")
            ? req.headers.authorization.slice(7).trim()
            : null;
        const access = req.cookies?.accessToken || bearer;
        const refresh = req.cookies?.refreshToken;

        try {
            if (access) {
                const decoded = verifyAccessToken(access);
                userId = decoded.sub;
                sessionId = decoded.sessionId;
            }
        } catch {
            // Access token may already be expired; check refresh token
        }

        if (!userId && refresh) {
            try {
                const decoded = verifyRefreshToken(refresh);
                userId = decoded.sub;
                sessionId = decoded.sessionId;
            } catch {
                // Ignore invalid refresh token on logout
            }
        }
    }

    if (userId && sessionId) {
        await Session.updateOne({ userId, sessionId }, { $set: { isActive: false } });
        await User.updateOne(
            { _id: userId, activeSessionId: sessionId },
            { $set: { activeSessionId: null } }
        );
        if (redisClient?.isReady) {
            await redisClient.del(`session:active:${userId}`);
        }
    }

    clearAuthCookies(res);

    return sendSuccess(res, 200, "Logged out successfully");
});
