import { redisClient } from "../config/redisConnection.js";

/**
 * Safely read a JSON value from Redis (returns null on miss or if Redis is unavailable).
 */
export const getCachedJson = async (key) => {
    try {
        if (!redisClient?.isReady) return null;
        const raw = await redisClient.get(key);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

/**
 * Safely write a JSON value to Redis with a TTL in seconds.
 */
export const setCachedJson = async (key, value, ttlSeconds = 30) => {
    try {
        if (!redisClient?.isReady) return;
        await redisClient.set(key, JSON.stringify(value), { EX: ttlSeconds });
    } catch {
        // Ignore transient Redis cache errors
    }
};

/**
 * Safely delete one or more cache keys from Redis.
 */
export const invalidateCacheKeys = async (keys = []) => {
    try {
        if (!redisClient?.isReady || keys.length === 0) return;
        await redisClient.del(keys);
    } catch {
        // Ignore transient Redis cache errors
    }
};
