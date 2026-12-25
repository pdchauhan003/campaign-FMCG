import { Worker } from "bullmq";
import { getBullRedisConnection, stopWarmupScheduler } from "../queues/warmupQueue.js";
import { runWarmupCycle } from "../services/warmupService.js";
import { runImapCheckCycle } from "../services/imapService.js";

let warmupWorker = null;
let isCycleRunning = false;
let lastRunAt = 0;

export const startWarmupWorker = () => {
    if (warmupWorker) return warmupWorker;

    warmupWorker = new Worker(
        "warmup-queue",
        async (job) => {
            // Prevent duplicate/overlapping runs if scheduler + heartbeat fire close together
            const now = Date.now();
            if (isCycleRunning) return;
            if (job.name === "warmup-heartbeat" && now - lastRunAt < 18 * 60 * 1000) {
                return;
            }

            isCycleRunning = true;
            lastRunAt = now;
            try {
                console.log(`[Warmup] Running cycle (${job.name}) at ${new Date().toLocaleTimeString()}`);
                try {
                    await runWarmupCycle();
                } catch (err) {
                    console.error("Warm-up send cycle error:", err.message);
                }

                try {
                    await runImapCheckCycle();
                } catch (err) {
                    console.error("Warm-up IMAP check cycle error:", err.message);
                }
            } finally {
                isCycleRunning = false;
            }
        },
        {
            connection: getBullRedisConnection(),
            concurrency: 1,
            lockDuration: 120000,
            stalledInterval: 30000
        }
    );

    warmupWorker.on("failed", (job, err) => {
        console.error(`Warm-up job ${job?.id} failed:`, err.message);
    });

    return warmupWorker;
};

export const stopWarmupWorker = async () => {
    stopWarmupScheduler();
    if (warmupWorker) {
        await warmupWorker.close();
        warmupWorker = null;
    }
};
