import crypto from "node:crypto";

const isProduction = () => process.env.NODE_ENV === "production";

const baseCookieOptions = () => ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: isProduction() ? "none" : "lax",
    path: "/"
});

/**
 * Save a security cookie that the browser sends back to confirm genuine requests.
 */
export const setCsrfCookie = (res) => {
    const csrfToken = crypto.randomBytes(32).toString("hex");
    res.cookie("csrfToken", csrfToken, {
        httpOnly: false,
        secure: isProduction(),
        sameSite: isProduction() ? "none" : "lax",
        path: "/",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
    return csrfToken;
};

/**
 * Save login cookies (accessToken, refreshToken, and csrfToken) in the browser.
 */
export const setAuthCookies = (res, { accessToken, refreshToken }) => {
    res.cookie("accessToken", accessToken, {
        ...baseCookieOptions(),
        maxAge: 15 * 60 * 1000 // 15 minutes
    });

    res.cookie("refreshToken", refreshToken, {
        ...baseCookieOptions(),
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });

    setCsrfCookie(res);
};

/**
 * Remove all login and security cookies when the user logs out.
 */
export const clearAuthCookies = (res) => {
    const options = baseCookieOptions();
    res.clearCookie("accessToken", options);
    res.clearCookie("refreshToken", options);
    res.clearCookie("csrfToken", {
        httpOnly: false,
        secure: isProduction(),
        sameSite: isProduction() ? "none" : "lax",
        path: "/"
    });
};
