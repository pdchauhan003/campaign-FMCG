import Lead from "../models/mongodb/Lead.js";
import { escapeRegex } from "../utils/accountUniqueness.js";
import { ApiError, sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getCachedJson, invalidateCacheKeys, setCachedJson } from "../utils/redisCache.js";

const buildDateFilter = (dateRange) => {
    if (!dateRange || dateRange === "all") return null;

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (dateRange === "today") {
        return { $gte: startOfToday };
    }
    if (dateRange === "yesterday") {
        const startOfYesterday = new Date(startOfToday);
        startOfYesterday.setDate(startOfYesterday.getDate() - 1);
        return { $gte: startOfYesterday, $lt: startOfToday };
    }
    if (dateRange === "7d") {
        const d = new Date(startOfToday);
        d.setDate(d.getDate() - 6);
        return { $gte: d };
    }
    if (dateRange === "30d") {
        const d = new Date(startOfToday);
        d.setDate(d.getDate() - 29);
        return { $gte: d };
    }
    if (dateRange === "month") {
        return { $gte: new Date(now.getFullYear(), now.getMonth(), 1) };
    }

    return null;
};

const invalidateLeadAndDashboardCache = (userId) =>
    invalidateCacheKeys([
        `leads:stats:${userId}`,
        `dashboard:stats:${userId}:monthly`,
        `dashboard:stats:${userId}:daily`
    ]);

const getLeadStatsCached = async (userId) => {
    const cacheKey = `leads:stats:${userId}`;
    const cached = await getCachedJson(cacheKey);
    if (cached) return cached;

    const statsAgg = await Lead.aggregate([
        { $match: { userId, isTrashed: false } },
        {
            $facet: {
                byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
                bySource: [{ $group: { _id: "$source", count: { $sum: 1 } } }],
                total: [{ $count: "count" }]
            }
        }
    ]);

    const aggResult = statsAgg[0] || {};
    const byStatus = {};
    for (const row of aggResult.byStatus || []) {
        byStatus[row._id] = row.count;
    }
    const bySource = {};
    for (const row of aggResult.bySource || []) {
        bySource[row._id] = row.count;
    }

    const stats = {
        totalLeads: aggResult.total?.[0]?.count || 0,
        byStatus,
        bySource
    };

    await setCachedJson(cacheKey, stats, 30);
    return stats;
};

/**
 * GET /api/leads
 * Supports both traditional page-based pagination and cursor-based infinite scroll (?mode=cursor&cursor=<id>&limit=10).
 */
export const listLeads = asyncHandler(async (req, res) => {
    const {
        search = "",
        industry = "all",
        source = "all",
        status = "all",
        dateRange = "all",
        page = 1,
        cursor,
        mode = "page",
        limit = 10
    } = req.validatedQuery || {};

    const userId = req.user._id;
    const filter = { userId, isTrashed: false };

    if (industry && industry !== "all") filter.industry = industry;
    if (source && source !== "all") filter.source = source;
    if (status && status !== "all") filter.status = status;

    const createdFilter = buildDateFilter(dateRange);
    if (createdFilter) filter.createdAt = createdFilter;

    if (search.trim()) {
        const regex = new RegExp(escapeRegex(search.trim()), "i");
        filter.$or = [{ name: regex }, { email: regex }, { company: regex }];
    }

    const safeLimit = [5, 10, 20, 50, 100].includes(Number(limit)) ? Number(limit) : 10;
    const isCursorMode = mode === "cursor" || Boolean(cursor);

    if (isCursorMode) {
        const cursorFilter = cursor ? { ...filter, _id: { $lt: cursor } } : filter;
        const [rows, total, stats] = await Promise.all([
            Lead.find(cursorFilter)
                .sort({ _id: -1 })
                .limit(safeLimit + 1)
                .lean(),
            cursor ? Promise.resolve(undefined) : Lead.countDocuments(filter),
            cursor ? Promise.resolve(undefined) : getLeadStatsCached(userId)
        ]);

        const hasMore = rows.length > safeLimit;
        const leads = hasMore ? rows.slice(0, safeLimit) : rows;
        const nextCursor = hasMore && leads.length > 0 ? String(leads[leads.length - 1]._id) : null;

        return sendSuccess(res, 200, "Leads fetched", {
            leads,
            pagination: {
                ...(total !== undefined ? { total } : {}),
                limit: safeLimit,
                hasMore,
                nextCursor
            },
            ...(stats !== undefined ? { stats } : {})
        });
    }

    const safePage = Math.max(1, Number(page) || 1);
    const skip = (safePage - 1) * safeLimit;

    const [leads, total, stats] = await Promise.all([
        Lead.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(safeLimit)
            .lean(),
        Lead.countDocuments(filter),
        getLeadStatsCached(userId)
    ]);

    return sendSuccess(res, 200, "Leads fetched", {
        leads,
        pagination: {
            total,
            page: safePage,
            limit: safeLimit,
            totalPages: Math.max(1, Math.ceil(total / safeLimit))
        },
        stats
    });
});

/**
 * POST /api/leads
 */
export const createLead = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const cleanEmail = req.body.email.trim().toLowerCase();

    const existing = await Lead.findOne({ userId, email: cleanEmail }).lean();
    if (existing) {
        if (existing.isTrashed) {
            const restored = await Lead.findByIdAndUpdate(
                existing._id,
                { ...req.body, email: cleanEmail, isTrashed: false },
                { new: true }
            );
            await invalidateLeadAndDashboardCache(userId);
            return sendSuccess(res, 201, "Lead added successfully", { lead: restored });
        }
        throw new ApiError(409, "A lead with this email already exists");
    }

    const lead = await Lead.create({
        ...req.body,
        userId,
        email: cleanEmail
    });

    await invalidateLeadAndDashboardCache(userId);
    return sendSuccess(res, 201, "Lead added successfully", { lead });
});

/**
 * POST /api/leads/bulk-import
 */
export const bulkImportLeads = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const { leads } = req.body;

    const existing = await Lead.find({ userId }, "email").lean();
    const usedEmails = new Set(existing.map((l) => l.email));

    const toInsert = [];
    const skipped = [];

    for (const row of leads) {
        const cleanEmail = row.email.trim().toLowerCase();
        if (usedEmails.has(cleanEmail)) {
            skipped.push({ email: cleanEmail, reason: "Email already exists" });
            continue;
        }
        usedEmails.add(cleanEmail);
        toInsert.push({
            userId,
            name: row.name.trim(),
            email: cleanEmail,
            phone: row.phone || "",
            company: row.company || "",
            country: row.country || "",
            industry: row.industry || "",
            source: row.source || "website",
            status: row.status || "new",
            tags: Array.isArray(row.tags) ? row.tags.slice(0, 5) : [],
            description: row.description || ""
        });
    }

    if (toInsert.length > 0) {
        await Lead.insertMany(toInsert);
        await invalidateLeadAndDashboardCache(userId);
    }

    return sendSuccess(res, 201, `Imported ${toInsert.length} lead(s)`, {
        insertedCount: toInsert.length,
        skippedCount: skipped.length,
        skipped
    });
});

/**
 * PATCH /api/leads/:id
 */
export const updateLead = asyncHandler(async (req, res) => {
    const lead = await Lead.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id, isTrashed: false },
        { $set: req.body },
        { new: true, runValidators: true }
    );

    if (!lead) {
        throw new ApiError(404, "Lead not found");
    }

    await invalidateLeadAndDashboardCache(req.user._id);
    return sendSuccess(res, 200, "Lead updated", { lead });
});

/**
 * DELETE /api/leads/:id
 */
export const archiveLead = asyncHandler(async (req, res) => {
    const lead = await Lead.findOneAndUpdate(
        { _id: req.params.id, userId: req.user._id },
        { $set: { isTrashed: true } },
        { new: true }
    );

    if (!lead) {
        throw new ApiError(404, "Lead not found");
    }

    await invalidateLeadAndDashboardCache(req.user._id);
    return sendSuccess(res, 200, "Lead archived");
});
