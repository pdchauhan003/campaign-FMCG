import { Queue } from "bullmq";
import { getBullRedisConnection } from "./warmupQueue.js";

let campaignQueue = null;

export const getCampaignQueue = () => {
    if (!campaignQueue) {
        campaignQueue = new Queue("campaign-queue", {
            connection: getBullRedisConnection()
        });
    }
    return campaignQueue;
};

/**
 * Enqueue a campaign dispatch job (instant or delayed).
 */
export const enqueueCampaignDispatch = async (campaignId, delayMs = 0) => {
    const queue = getCampaignQueue();
    await queue.add(
        "dispatch-campaign",
        { campaignId: String(campaignId) },
        {
            delay: Math.max(0, delayMs),
            attempts: 3,
            backoff: { type: "exponential", delay: 5000 },
            removeOnComplete: 50,
            removeOnFail: 50
        }
    );
};
