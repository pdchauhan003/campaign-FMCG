const isProduction = () => process.env.NODE_ENV === "production";

const baseCookieOptions = () => ({
    httpOnly: true,
    secure: isProduction(),
    sameSite: isProduction() ? "none" : "lax",
    path: "/"
});

/**
 * Store accessToken and refreshToken in HttpOnly cookies.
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
};

/**
 * Clear accessToken and refreshToken cookies on logout or invalid session.
 */
export const clearAuthCookies = (res) => {
    const options = baseCookieOptions();
    res.clearCookie("accessToken", options);
    res.clearCookie("refreshToken", options);
};
