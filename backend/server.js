import "dotenv/config";
import http from "node:http";
import dns from "node:dns";
import mongoose from "mongoose";
import app from "./app.js";
import mongoConnection from "./config/mongoConnection.js";
import redisConnection, { redisClient } from "./config/redisConnection.js";
import { initSocket } from "./config/socketConnection.js";
import { scheduleWarmupTick } from "./queues/warmupQueue.js";
import { startWarmupWorker, stopWarmupWorker } from "./workers/warmupWorker.js";
import { startCampaignWorker, stopCampaignWorker } from "./workers/campaignWorker.js";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const PORT = process.env.PORT || 5002;
let httpServer;

const startServer = async () => {
    try {
        await mongoConnection();
        await redisConnection();

        httpServer = http.createServer(app);
        initSocket(httpServer);

        startWarmupWorker();
        startCampaignWorker();
        await scheduleWarmupTick();

        httpServer.listen(PORT, () => {
            console.log(`Server & Socket.IO started on port: ${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start server:", error.message);
        process.exit(1);
    }
};

const shutdown = async (signal) => {
    console.log(`${signal} received. Shutting down gracefully...`);
    await stopWarmupWorker();
    await stopCampaignWorker();
    if (httpServer) {
        httpServer.close();
    }
    if (redisClient?.isOpen) {
        await redisClient.quit();
    }
    if (mongoose.connection.readyState === 1) {
        await mongoose.connection.close();
    }
    process.exit(0);
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
