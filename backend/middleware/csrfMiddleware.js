import crypto from "node:crypto";
import { ApiError } from "../utils/apiResponse.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Make sure form submissions and updates come from our own website, not an outside site.
 * Mobile apps using Bearer tokens do not need this check.
 */
export const csrfProtect = (req, res, next) => {
    if (SAFE_METHODS.has(req.method)) {
        return next();
    }

    // Mobile apps use a token header instead of cookies, so skip this check for them
    const hasBearer = req.headers.authorization?.startsWith("Bearer ");
    const hasAuthCookie = Boolean(req.cookies?.accessToken || req.cookies?.refreshToken);
    if (hasBearer && !hasAuthCookie) {
        return next();
    }

    // Verify the security token whenever browser login cookies are used
    const cookieToken = req.cookies?.csrfToken;
    const headerToken = req.headers["x-csrf-token"];

    if (!hasAuthCookie && !cookieToken) {
        return next();
    }

    if (!cookieToken || !headerToken || typeof headerToken !== "string") {
        return next(new ApiError(403, "CSRF token missing"));
    }

    const cookieBuf = Buffer.from(cookieToken);
    const headerBuf = Buffer.from(headerToken);

    if (cookieBuf.length !== headerBuf.length || !crypto.timingSafeEqual(cookieBuf, headerBuf)) {
        return next(new ApiError(403, "Invalid CSRF token"));
    }

    next();
};
