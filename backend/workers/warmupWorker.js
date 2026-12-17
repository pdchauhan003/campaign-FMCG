import { Worker } from "bullmq";
import { getBullRedisConnection } from "../queues/warmupQueue.js";
import { runWarmupCycle } from "../services/warmupService.js";
import { runImapCheckCycle } from "../services/imapService.js";

let warmupWorker = null;

export const startWarmupWorker = () => {
    if (warmupWorker) return warmupWorker;

    warmupWorker = new Worker(
        "warmup-queue",
        async () => {
            await runWarmupCycle();
            await runImapCheckCycle();
        },
        {
            connection: getBullRedisConnection(),
            concurrency: 1
        }
    );

    warmupWorker.on("failed", (job, err) => {
        console.error(`Warm-up job ${job?.id} failed:`, err.message);
    });

    return warmupWorker;
};

export const stopWarmupWorker = async () => {
    if (warmupWorker) {
        await warmupWorker.close();
        warmupWorker = null;
    }
};
