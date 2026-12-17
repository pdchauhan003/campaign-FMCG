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

export const getWarmupQueue = () => {
    if (!warmupQueue) {
        warmupQueue = new Queue("warmup-queue", {
            connection: getBullRedisConnection()
        });
    }
    return warmupQueue;
};

/**
 * Schedule automatic warm-up emails every 5 minutes.
 */
export const scheduleWarmupTick = async () => {
    const queue = getWarmupQueue();
    await queue.add(
        "warmup-tick",
        {},
        {
            repeat: { every: 5 * 60 * 1000 },
            removeOnComplete: 20,
            removeOnFail: 20
        }
    );
};
