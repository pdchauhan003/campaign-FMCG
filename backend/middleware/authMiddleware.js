import { verifyAccessToken } from "../assets/security/jwt.js";
import { clearAuthCookies } from "../assets/security/cookies.js";
import { redisClient } from "../config/redisConnection.js";
import User from "../models/mongodb/User.js";
import { ApiError } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/**
 * Check if the user is logged in (via browser cookie or mobile token)
 * and make sure this is still their active device.
 */
export const authenticate = asyncHandler(async (req, res, next) => {
    const bearerHeader = req.headers.authorization;
    const bearerToken =
        bearerHeader && bearerHeader.startsWith("Bearer ")
            ? bearerHeader.slice(7).trim()
            : null;

    const token = req.cookies?.accessToken || bearerToken;

    if (!token) {
        throw new ApiError(401, "Authentication required");
    }

    let decoded;
    try {
        decoded = verifyAccessToken(token);
    } catch {
        throw new ApiError(401, "Invalid or expired access token");
    }

    const userId = decoded.sub;
    const sessionId = decoded.sessionId;

    // Quickly check Redis to see which device is currently active
    let activeSessionId = null;
    if (redisClient?.isReady) {
        activeSessionId = await redisClient.get(`session:active:${userId}`);
    }

    const user = await User.findById(userId).select("name email role activeSessionId isSuspended");
    if (!user) {
        clearAuthCookies(res);
        throw new ApiError(401, "Account not found");
    }

    if (user.isSuspended) {
        clearAuthCookies(res);
        throw new ApiError(403, "Account is suspended. Contact administrator.");
    }

    const expectedSessionId = activeSessionId || user.activeSessionId;

    if (!expectedSessionId || expectedSessionId !== sessionId) {
        clearAuthCookies(res);
        throw new ApiError(401, "Session expired or logged in from another device");
    }

    // Save the active device ID in Redis for faster checks next time
    if (!activeSessionId && redisClient?.isReady) {
        await redisClient.set(`session:active:${userId}`, expectedSessionId, { EX: 7 * 24 * 60 * 60 });
    }

    req.user = {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        sessionId
    };

    next();
});
