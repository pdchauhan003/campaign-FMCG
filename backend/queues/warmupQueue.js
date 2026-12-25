import IORedis from "ioredis";
import { Queue } from "bullmq";

export const getBullRedisConnection = () => {
    const redisUri = process.env.REDIS_URI;
    if (!redisUri) {
        throw new Error("REDIS_URI is not defined in environment variables");
    }

    return new IORedis(redisUri, {
        maxRetriesPerRequest: null
    });
};

let warmupQueue = null;
let heartbeatTimer = null;
const TWENTY_MINUTES_MS = 20 * 60 * 1000;

export const getWarmupQueue = () => {
    if (!warmupQueue) {
        warmupQueue = new Queue("warmup-queue", {
            connection: getBullRedisConnection()
        });
    }
    return warmupQueue;
};

/**
 * Schedule automatic warm-up emails every 20 minutes using BullMQ Job Scheduler,
 * an immediate startup tick, and a reliable 20-minute heartbeat fallback.
 */
export const scheduleWarmupTick = async () => {
    const queue = getWarmupQueue();

    await queue.upsertJobScheduler(
        "warmup-tick-scheduler",
        { every: TWENTY_MINUTES_MS },
        {
            name: "warmup-tick",
            data: {},
            opts: {
                removeOnComplete: 20,
                removeOnFail: 20
            }
        }
    );

    await queue.add(
        "warmup-immediate",
        {},
        {
            removeOnComplete: 10,
            removeOnFail: 10
        }
    );

    // Reliable in-process 20-minute heartbeat in case BullMQ delayed-job scheduler misses a beat
    if (!heartbeatTimer) {
        heartbeatTimer = setInterval(async () => {
            try {
                await queue.add(
                    "warmup-heartbeat",
                    {},
                    {
                        removeOnComplete: 10,
                        removeOnFail: 10
                    }
                );
            } catch (err) {
                console.error("Warm-up heartbeat enqueue error:", err.message);
            }
        }, TWENTY_MINUTES_MS);

        if (typeof heartbeatTimer.unref === "function") {
            heartbeatTimer.unref();
        }
    }
};

export const stopWarmupScheduler = () => {
    if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
    }
};
