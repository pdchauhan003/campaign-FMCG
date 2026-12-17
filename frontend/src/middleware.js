import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const AUTH_ROUTES = ["/login", "/register", "/verifyotp", "/forgotpassword"];
const PROTECTED_PREFIXES = ["/warmuppool", "/warmupaccount", "/leads", "/campaign"];
const ADMIN_ROUTES = ["/warmuppool"];

const verifyJwt = async (token, secret) => {
    if (!token || !secret) return null;
    try {
        const key = new TextEncoder().encode(secret);
        const { payload } = await jwtVerify(token, key);
        return payload;
    } catch {
        return null;
    }
};

export async function middleware(request) {
    const { pathname, searchParams } = request.nextUrl;

    if (pathname === "/login" && searchParams.get("logout") === "1") {
        const response = NextResponse.next();
        response.cookies.delete("accessToken");
        response.cookies.delete("refreshToken");
        response.cookies.delete("csrfToken");
        return response;
    }

    const accessToken = request.cookies.get("accessToken")?.value;
    const refreshToken = request.cookies.get("refreshToken")?.value;

    let verifiedPayload = await verifyJwt(accessToken, process.env.JWT_ACCESS_SECRET);
    if (!verifiedPayload && refreshToken) {
        verifiedPayload = await verifyJwt(refreshToken, process.env.JWT_REFRESH_SECRET);
    }

    const isAuthenticated = Boolean(verifiedPayload);

    // If already logged in, keep the user away from login/register/OTP pages
    if (isAuthenticated && AUTH_ROUTES.includes(pathname)) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    const isProtected =
        pathname === "/" ||
        PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));

    // If not logged in or login cookie is invalid, send the user to the login page
    if (!isAuthenticated && isProtected) {
        const response = NextResponse.redirect(new URL("/login", request.url));
        if (accessToken || refreshToken) {
            response.cookies.delete("accessToken");
            response.cookies.delete("refreshToken");
            response.cookies.delete("csrfToken");
        }
        return response;
    }

    // Only allow admins to open admin-only pages like Warm-up Pool
    if (isAuthenticated && pathname.startsWith("/warmuppool")) {
        if (verifiedPayload.role !== "admin") {
            return NextResponse.redirect(new URL("/", request.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/",
        "/login",
        "/register",
        "/verifyotp",
        "/forgotpassword",
        "/warmuppool/:path*",
        "/warmupaccount/:path*",
        "/leads/:path*",
        "/campaign/:path*"
    ]
};
