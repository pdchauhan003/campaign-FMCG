import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/authRoutes.js";
import warmupPoolRoutes from "./routes/warmupPoolRoutes.js";
import warmupAccountRoutes from "./routes/warmupAccountRoutes.js";
import { apiLimiter } from "./middleware/rateLimitMiddleware.js";
import { csrfProtect } from "./middleware/csrfMiddleware.js";
import { notFoundHandler, errorHandler } from "./middleware/errorMiddleware.js";

const app = express();

app.set("trust proxy", 1);

const allowedOrigins = process.env.CLIENT_URL
    ? process.env.CLIENT_URL.split(",").map((origin) => origin.trim())
    : ["http://localhost:3000", "http://localhost:3001"];

app.use(helmet());
app.use(
    cors({
        origin: allowedOrigins,
        credentials: true
    })
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

app.get("/health", (req, res) => {
    res.status(200).json({ success: true, status: "ok" });
});

app.use("/api", apiLimiter, csrfProtect);
app.use("/api/auth", authRoutes);
app.use("/api/warmuppool", warmupPoolRoutes);
app.use("/api/warmupaccount", warmupAccountRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
