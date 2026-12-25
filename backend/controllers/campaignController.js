import Campaign from "../models/mongodb/Campaign.js";
import { enqueueCampaignDispatch } from "../queues/campaignQueue.js";
import { escapeRegex } from "../utils/accountUniqueness.js";
import { ApiError, sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/**
 * GET /api/campaigns
 */
export const listCampaigns = asyncHandler(async (req, res) => {
    const {
        search = "",
        draftOnly = "false",
        status = "all",
        category = "all",
        page = 1,
        limit = 12
    } = req.validatedQuery || {};

    const userId = req.user._id;
    const filter = { userId };

    if (draftOnly === "true") {
        filter.status = "draft";
    } else if (status && status !== "all") {
        filter.status = status;
    }

    if (category && category !== "all") {
        filter.category = category;
    }

    if (search.trim()) {
        const regex = new RegExp(escapeRegex(search.trim()), "i");
        filter.$or = [{ name: regex }, { description: regex }, { tags: regex }];
    }

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = [6, 12, 24, 48].includes(Number(limit)) ? Number(limit) : 12;
    const skip = (safePage - 1) * safeLimit;

    const [campaigns, total, statusAgg] = await Promise.all([
        Campaign.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(safeLimit)
            .lean(),
        Campaign.countDocuments(filter),
        Campaign.aggregate([
            { $match: { userId } },
            { $group: { _id: "$status", count: { $sum: 1 } } }
        ])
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

    let totalCampaigns = 0;
    for (const row of statusAgg) {
        totalCampaigns += row.count;
        if (byStatus[row._id] !== undefined) {
            byStatus[row._id] = row.count;
        }
    }

    return sendSuccess(res, 200, "Campaigns fetched", {
        campaigns,
        pagination: {
            total,
            page: safePage,
            limit: safeLimit,
            totalPages: Math.max(1, Math.ceil(total / safeLimit))
        },
        stats: {
            totalCampaigns,
            byStatus
        }
    });
});

/**
 * GET /api/campaigns/:id
 */
export const getCampaignById = asyncHandler(async (req, res) => {
    const campaign = await Campaign.findOne({
        _id: req.params.id,
        userId: req.user._id
    })
        .populate("accountIds", "name email category healthScore status activity dailyLimit sentToday dailyLimits usage isVerified isCampaignReady")
        .populate("leadIds", "name email company country industry source status tags")
        .lean();

    if (!campaign) {
        throw new ApiError(404, "Campaign not found");
    }

    return sendSuccess(res, 200, "Campaign fetched", { campaign });
});

/**
 * POST /api/campaigns
 */
export const createCampaign = asyncHandler(async (req, res) => {
    const campaign = await Campaign.create({
        ...req.body,
        userId: req.user._id,
        status: "draft",
        currentStep: 1
    });

    return sendSuccess(res, 201, "Campaign draft created", { campaign });
});

/**
 * PATCH /api/campaigns/:id
 * Auto-save any step of the 7-step campaign builder.
 */
export const updateCampaign = asyncHandler(async (req, res) => {
    const updates = { ...req.body };

    if (Array.isArray(updates.leadIds)) {
        updates.recipientCount = updates.leadIds.length;
        updates["stats.totalLeads"] = updates.leadIds.length;
    }

    const campaign = await Campaign.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { $set: updates },
        { new: true, runValidators: true }
    );

    if (!campaign) {
        throw new ApiError(404, "Campaign not found");
    }

    return sendSuccess(res, 200, "Campaign saved", { campaign });
});

/**
 * POST /api/campaigns/:id/launch
 */
export const launchCampaign = asyncHandler(async (req, res) => {
    const campaign = await Campaign.findOne({
        _id: req.params.id,
        userId: req.user._id
    });

    if (!campaign) {
        throw new ApiError(404, "Campaign not found");
    }

    if (!campaign.initialEmail?.subject || !campaign.initialEmail?.bodyHtml) {
        throw new ApiError(400, "Please complete the Initial Email subject and content first.");
    }
    if (!campaign.leadIds?.length) {
        throw new ApiError(400, "Please select at least 1 lead before launching.");
    }
    if (!campaign.accountIds?.length) {
        throw new ApiError(400, "Please select at least 1 sender account before launching.");
    }

    const isScheduled = campaign.schedule?.mode === "scheduled" && campaign.schedule?.startDate;
    let delayMs = 0;

    if (isScheduled) {
        const startAt = new Date(campaign.schedule.startDate);
        delayMs = Math.max(0, startAt.getTime() - Date.now());
        campaign.status = delayMs > 0 ? "scheduled" : "running";
    } else {
        campaign.status = "running";
    }

    await campaign.save();
    await enqueueCampaignDispatch(campaign._id, delayMs);

    return sendSuccess(res, 200, "Campaign launched successfully", { campaign });
});

/**
 * PATCH /api/campaigns/:id/status
 */
export const updateCampaignStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;
    const campaign = await Campaign.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { $set: { status } },
        { new: true }
    );

    if (!campaign) {
        throw new ApiError(404, "Campaign not found");
    }

    if (status === "running") {
        await enqueueCampaignDispatch(campaign._id, 0);
    }

    return sendSuccess(res, 200, `Campaign marked as ${status}`, { campaign });
});

/**
 * POST /api/campaigns/:id/copy
 */
export const copyCampaign = asyncHandler(async (req, res) => {
    const source = await Campaign.findOne({
        _id: req.params.id,
        userId: req.user._id
    }).lean();

    if (!source) {
        throw new ApiError(404, "Campaign not found");
    }

    const copiedName = `${source.name} (Copy)`.slice(0, 100);
    const copied = await Campaign.create({
        userId: req.user._id,
        name: copiedName,
        description: source.description || "",
        category: source.category,
        tags: source.tags || [],
        status: "draft",
        currentStep: 1,
        campaignType: source.campaignType || "single",
        stopOnReply: source.stopOnReply !== false,
        initialEmail: source.initialEmail,
        followUpTemplates: source.followUpTemplates || [],
        leadIds: source.leadIds || [],
        accountIds: source.accountIds || [],
        recipientCount: source.leadIds?.length || 0,
        distributionMode: source.distributionMode || "round_robin",
        manualDistribution: source.manualDistribution || [],
        schedule: source.schedule || {}
    });

    return sendSuccess(res, 201, "Campaign copied as draft", { campaign: copied });
});

/**
 * POST /api/campaigns/:id/leads
 * Append additional leads to scheduled, running, paused, or draft campaigns.
 */
export const addMoreLeads = asyncHandler(async (req, res) => {
    const campaign = await Campaign.findOne({
        _id: req.params.id,
        userId: req.user._id
    });

    if (!campaign) {
        throw new ApiError(404, "Campaign not found");
    }

    if (!["draft", "scheduled", "running", "paused"].includes(campaign.status)) {
        throw new ApiError(409, `Cannot add leads to a ${campaign.status} campaign`);
    }

    const existingSet = new Set((campaign.leadIds || []).map((id) => String(id)));
    const newIds = (req.body.leadIds || []).filter((id) => !existingSet.has(String(id)));
    const mergedLeadIds = [...(campaign.leadIds || []), ...newIds];

    campaign.leadIds = mergedLeadIds;
    campaign.recipientCount = mergedLeadIds.length;
    campaign.stats.totalLeads = mergedLeadIds.length;

    if (Array.isArray(req.body.manualDistribution)) {
        campaign.manualDistribution = req.body.manualDistribution;
    }

    await campaign.save();
    return sendSuccess(res, 200, `Added ${newIds.length} new lead(s)`, {
        campaign,
        addedCount: newIds.length
    });
});

/**
 * DELETE /api/campaigns/:id
 */
export const deleteCampaign = asyncHandler(async (req, res) => {
    const campaign = await Campaign.findOne({
        _id: req.params.id,
        userId: req.user._id
    });

    if (!campaign) {
        throw new ApiError(404, "Campaign not found");
    }

    if (!["draft", "stopped"].includes(campaign.status)) {
        throw new ApiError(409, "Only draft or stopped campaigns can be deleted");
    }

    await campaign.deleteOne();
    return sendSuccess(res, 200, "Campaign deleted");
});
