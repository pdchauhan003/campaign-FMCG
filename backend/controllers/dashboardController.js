import Campaign from "../models/mongodb/Campaign.js";
import Lead from "../models/mongodb/Lead.js";
import EmailLog from "../models/mongodb/EmailLog.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getCachedJson, setCachedJson } from "../utils/redisCache.js";

const buildDateBuckets = (range) => {
    const now = new Date();
    const buckets = [];

    if (range === "daily") {
        for (let i = 13; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(now.getDate() - i);
            const key = d.toISOString().slice(0, 10);
            const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
            buckets.push({ key, label, sent: 0, delivered: 0, replied: 0, failed: 0, campaigns: 0 });
        }
    } else {
        for (let i = 5; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
            const label = d.toLocaleDateString("en-US", { month: "short" });
            buckets.push({ key, label, sent: 0, delivered: 0, replied: 0, failed: 0, campaigns: 0 });
        }
    }

    return buckets;
};

/**
 * GET /api/dashboard/stats?range=monthly|daily
 */
export const getDashboardStats = asyncHandler(async (req, res) => {
    const range = req.validatedQuery?.range || "monthly";
    const userId = req.user._id;
    const cacheKey = `dashboard:stats:${userId}:${range}`;

    const cached = await getCachedJson(cacheKey);
    if (cached) {
        return sendSuccess(res, 200, "Dashboard stats fetched", cached);
    }

    const now = new Date();

    const startDate =
        range === "daily"
            ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 13)
            : new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const dateFormat = range === "daily" ? "%Y-%m-%d" : "%Y-%m";

    const [campaignAgg, leadAgg, activityLogsAgg, campaignTimeAgg, recentCampaigns] =
        await Promise.all([
            Campaign.aggregate([
                { $match: { userId } },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 },
                        recipients: { $sum: "$recipientCount" },
                        sent: { $sum: "$stats.sentCount" },
                        delivered: { $sum: "$stats.deliveredCount" },
                        failed: { $sum: "$stats.failedCount" },
                        bounced: { $sum: "$stats.bouncedCount" },
                        replied: { $sum: "$stats.repliedCount" }
                    }
                }
            ]),
            Lead.aggregate([
                { $match: { userId, isTrashed: false } },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 }
                    }
                }
            ]),
            EmailLog.aggregate([
                {
                    $match: {
                        userId,
                        type: { $in: ["campaign", "followup"] },
                        createdAt: { $gte: startDate }
                    }
                },
                {
                    $group: {
                        _id: {
                            bucket: { $dateToString: { format: dateFormat, date: "$createdAt" } },
                            status: "$status"
                        },
                        count: { $sum: 1 }
                    }
                }
            ]),
            Campaign.aggregate([
                {
                    $match: {
                        userId,
                        createdAt: { $gte: startDate }
                    }
                },
                {
                    $group: {
                        _id: { $dateToString: { format: dateFormat, date: "$createdAt" } },
                        count: { $sum: 1 }
                    }
                }
            ]),
            Campaign.find({ userId })
                .sort({ createdAt: -1 })
                .limit(5)
                .select("name category recipientCount status stats createdAt")
                .lean()
        ]);

    const byStatus = {
        draft: 0,
        scheduled: 0,
        running: 0,
        paused: 0,
        stopped: 0,
        completed: 0,
        failed: 0
    };

    const emails = {
        recipients: 0,
        sent: 0,
        delivered: 0,
        failed: 0,
        bounced: 0,
        replied: 0,
        deliveryRate: 0
    };

    let totalCampaigns = 0;

    for (const row of campaignAgg) {
        totalCampaigns += row.count;
        if (byStatus[row._id] !== undefined) {
            byStatus[row._id] = row.count;
        }
        emails.recipients += row.recipients || 0;
        emails.sent += row.sent || 0;
        emails.delivered += row.delivered || 0;
        emails.failed += row.failed || 0;
        emails.bounced += row.bounced || 0;
        emails.replied += row.replied || 0;
    }

    emails.deliveryRate =
        emails.sent > 0 ? Math.round((emails.delivered / emails.sent) * 100) : 0;

    let totalLeads = 0;
    const leadsByStatus = {};
    for (const row of leadAgg) {
        totalLeads += row.count;
        leadsByStatus[row._id] = row.count;
    }

    const buckets = buildDateBuckets(range);
    const bucketMap = new Map(buckets.map((b) => [b.key, b]));

    for (const row of activityLogsAgg) {
        const b = bucketMap.get(row._id.bucket);
        if (!b) continue;
        if (row._id.status === "sent") b.sent += row.count;
        else if (row._id.status === "delivered") {
            b.sent += row.count;
            b.delivered += row.count;
        } else if (row._id.status === "replied") {
            b.sent += row.count;
            b.delivered += row.count;
            b.replied += row.count;
        } else if (row._id.status === "failed" || row._id.status === "bounced") {
            b.failed += row.count;
        }
    }

    for (const row of campaignTimeAgg) {
        const b = bucketMap.get(row._id);
        if (b) b.campaigns = row.count;
    }

    const payload = {
        range,
        campaigns: {
            totalCampaigns,
            active: byStatus.running + byStatus.scheduled,
            byStatus,
            emails
        },
        leads: {
            totalLeads,
            byStatus: leadsByStatus
        },
        activitySeries: buckets,
        recentCampaigns
    };

    await setCachedJson(cacheKey, payload, 30);

    return sendSuccess(res, 200, "Dashboard stats fetched", payload);
});
