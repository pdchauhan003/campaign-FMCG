import jwt from "jsonwebtoken";

const getSecrets = () => {
    const accessSecret = process.env.JWT_ACCESS_SECRET;
    const refreshSecret = process.env.JWT_REFRESH_SECRET;

    if (!accessSecret || !refreshSecret) {
        throw new Error("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be set in .env");
    }

    return { accessSecret, refreshSecret };
};

/**
 * Generate short-lived access token bound to userId, role, and sessionId.
 */
export const signAccessToken = ({ userId, role, sessionId }) => {
    const { accessSecret } = getSecrets();
    return jwt.sign(
        { sub: String(userId), role, sessionId, type: "access" },
        accessSecret,
        { expiresIn: process.env.JWT_ACCESS_EXPIRES || "15m" }
    );
};

/**
 * Generate long-lived refresh token bound to userId, role, and sessionId.
 */
export const signRefreshToken = ({ userId, role, sessionId }) => {
    const { refreshSecret } = getSecrets();
    return jwt.sign(
        { sub: String(userId), role, sessionId, type: "refresh" },
        refreshSecret,
        { expiresIn: process.env.JWT_REFRESH_EXPIRES || "7d" }
    );
};

/**
 * Verify access token and return decoded payload.
 */
export const verifyAccessToken = (token) => {
    const { accessSecret } = getSecrets();
    const decoded = jwt.verify(token, accessSecret);
    if (decoded.type !== "access") {
        throw new Error("Invalid token type");
    }
    return decoded;
};

/**
 * Verify refresh token and return decoded payload.
 */
export const verifyRefreshToken = (token) => {
    const { refreshSecret } = getSecrets();
    const decoded = jwt.verify(token, refreshSecret);
    if (decoded.type !== "refresh") {
        throw new Error("Invalid token type");
    }
    return decoded;
};
