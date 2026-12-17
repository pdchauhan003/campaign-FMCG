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
 * Create a short-lived login pass (access token) for the user's current device.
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
 * Create a longer-lasting pass (refresh token) used to stay logged in.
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
 * Check if an access token is valid and read the user info inside it.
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
 * Check if a refresh token is valid and read the user info inside it.
 */
export const verifyRefreshToken = (token) => {
    const { refreshSecret } = getSecrets();
    const decoded = jwt.verify(token, refreshSecret);
    if (decoded.type !== "refresh") {
        throw new Error("Invalid token type");
    }
    return decoded;
};
