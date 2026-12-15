import crypto from "node:crypto";
import User from "../models/mongodb/User.js";
import Session from "../models/mongodb/Session.js";
import { redisClient } from "../config/redisConnection.js";
import {
    signAccessToken,
    signRefreshToken,
    verifyRefreshToken
} from "../assets/security/jwt.js";
import { hashToken } from "../assets/security/encryption.js";
import { setAuthCookies, clearAuthCookies } from "../assets/security/cookies.js";
import { ApiError, sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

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
 * Create a new single-device session, invalidate previous sessions,
 * cache activeSessionId in Redis, and set HttpOnly auth cookies.
 */
const issueDeviceSession = async (req, res, user, deviceInfo) => {
    const sessionId = crypto.randomUUID();

    // Invalidate all older sessions for this user (closes old mobile/web devices)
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
        role: "user"
    });

    const { accessToken, refreshToken, sessionId } = await issueDeviceSession(
        req,
        res,
        user,
        deviceInfo
    );

    return sendSuccess(res, 201, "Account registered successfully", {
        user: sanitizeUser(user),
        sessionId,
        accessToken,
        refreshToken
    });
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

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
        throw new ApiError(401, "Invalid email or password");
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
 * POST /api/auth/refresh
 * Rotates refresh token and rejects old-device sessions.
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
        // Possible token reuse: revoke active session for safety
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
    const { _id: userId, sessionId } = req.user;

    await Session.updateOne(
        { userId, sessionId },
        { $set: { isActive: false } }
    );

    await User.updateOne(
        { _id: userId, activeSessionId: sessionId },
        { $set: { activeSessionId: null } }
    );

    if (redisClient?.isReady) {
        await redisClient.del(`session:active:${userId}`);
    }

    clearAuthCookies(res);

    return sendSuccess(res, 200, "Logged out successfully");
});
