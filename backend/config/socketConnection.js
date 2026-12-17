import { Server } from "socket.io";
import { verifyAccessToken } from "../assets/security/jwt.js";
import { redisClient } from "./redisConnection.js";
import User from "../models/mongodb/User.js";

let io = null;

const parseCookieToken = (cookieHeader = "", name = "accessToken") => {
    const match = cookieHeader
        .split(";")
        .map((c) => c.trim())
        .find((c) => c.startsWith(`${name}=`));
    return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
};

export const initSocket = (httpServer) => {
    const allowedOrigins = process.env.CLIENT_URL
        ? process.env.CLIENT_URL.split(",").map((origin) => origin.trim())
        : ["http://localhost:3000", "http://localhost:3001"];

    io = new Server(httpServer, {
        cors: {
            origin: allowedOrigins,
            credentials: true
        }
    });

    io.use(async (socket, next) => {
        try {
            const cookieToken = parseCookieToken(socket.handshake.headers.cookie, "accessToken");
            const authToken = socket.handshake.auth?.token;
            const token = cookieToken || authToken;

            if (!token) {
                return next(new Error("Authentication required"));
            }

            const decoded = verifyAccessToken(token);
            const userId = decoded.sub;

            let activeSessionId = null;
            if (redisClient?.isReady) {
                activeSessionId = await redisClient.get(`session:active:${userId}`);
            }

            if (!activeSessionId) {
                const user = await User.findById(userId).select("activeSessionId isSuspended");
                if (!user || user.isSuspended) {
                    return next(new Error("Account unavailable"));
                }
                activeSessionId = user.activeSessionId;
            }

            if (!activeSessionId || activeSessionId !== decoded.sessionId) {
                return next(new Error("Session expired or logged in from another device"));
            }

            socket.user = {
                userId,
                role: decoded.role,
                sessionId: decoded.sessionId
            };
            next();
        } catch {
            next(new Error("Invalid or expired socket token"));
        }
    });

    io.on("connection", (socket) => {
        const { userId, role } = socket.user;
        socket.join(`user:${userId}`);
        socket.join(`role:${role}`);

        socket.emit("connected", {
            userId,
            role,
            message: "Socket connected"
        });

        socket.on("disconnect", () => {
            // Cleanup handled automatically by Socket.IO rooms
        });
    });

    return io;
};

export const getIO = () => {
    if (!io) {
        throw new Error("Socket.IO has not been initialized");
    }
    return io;
};
