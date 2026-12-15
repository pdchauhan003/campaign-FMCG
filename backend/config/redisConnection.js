import { createClient } from "redis";

const getRedisClient = () => {
    const redisUri = process.env.REDIS_URI;
    if (!redisUri) {
        throw new Error("REDIS_URI is not defined in environment variables");
    }

    const client = createClient({
        url: redisUri,
        socket: {
            reconnectStrategy: (retries) => {
                if (retries > 10) {
                    console.error("Redis reconnection limit reached");
                    return new Error("Redis reconnection failed");
                }

                return Math.min(retries * 500, 5000);
            },
            connectTimeout: 10000
        }
    });

    client.on("error", (error) => {
        console.error("Redis Client Error:", error.message);
    });

    client.on("connect", () => {
        console.log("Redis Connecting...");
    });

    client.on("ready", () => {
        console.log("Redis Connected Successfully");
    });

    client.on("reconnecting", () => {
        console.log("Redis Reconnecting...");
    });

    return client;
};

let redisClient;

const redisConnection = async () => {
    try {
        if (!redisClient) {
            redisClient = getRedisClient();
        }

        if (!redisClient.isOpen) {
            await redisClient.connect();
        }

        return redisClient;

    } catch (error) {
        console.error("Redis Connection Failed:", error.message);
        throw error;
    }
};

export { redisClient };

export default redisConnection;