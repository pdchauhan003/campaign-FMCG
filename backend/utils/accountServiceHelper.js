import WarmupPool from "../models/mongodb/WarmupPool.js";
import EmailAccount from "../models/mongodb/EmailAccount.js";
import EmailLog from "../models/mongodb/EmailLog.js";
import { encryptSecret } from "../assets/security/encryption.js";
import { getCachedJson, setCachedJson } from "./redisCache.js";
import { verifySmtpCredentials } from "./smtpHelper.js";
import { checkDomainDns } from "./dnsHelper.js";
import { ensureAccountUnique, escapeRegex } from "./accountUniqueness.js";
import { resolveProviderLimits } from "../config/providerLimits.js";
import { ApiError } from "./apiResponse.js";

const BULK_VERIFY_CONCURRENCY = 5;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const verifyWithSingleRetry = async ({ email, appPassword, category }) => {
    try {
        const verified = await verifySmtpCredentials({ email, appPassword, category });
        return { ok: true, verified, retried: false };
    } catch {
        // Retry once after a short pause in case of a temporary network hiccup
        await sleep(300);
        try {
            const verified = await verifySmtpCredentials({ email, appPassword, category });
            return { ok: true, verified, retried: true };
        } catch (retryError) {
            return { ok: false, retried: true, reason: retryError.message };
        }
    }
};

/**
 * Build MongoDB search and category filter.
 */
export const buildAccountFilter = ({ search = "", category = "all", baseFilter = {} }) => {
    const filter = { ...baseFilter };
    if (category && category !== "all") {
        filter.category = category;
    }
    if (search.trim()) {
        const regex = new RegExp(escapeRegex(search.trim()), "i");
        filter.$or = [{ name: regex }, { email: regex }];
    }
    return filter;
};

/**
 * Fetch paginated accounts with linked user details.
 */
export const paginateAccounts = async ({ Model, filter, page = 1, limit = 10, populateField }) => {
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = [5, 10, 50, 100].includes(Number(limit)) ? Number(limit) : 10;
    const skip = (safePage - 1) * safeLimit;

    const [accounts, total] = await Promise.all([
        Model.find(filter)
            .populate(populateField, "name email role")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(safeLimit)
            .lean(),
        Model.countDocuments(filter)
    ]);

    return {
        accounts,
        pagination: {
            total,
            page: safePage,
            limit: safeLimit,
            totalPages: Math.max(1, Math.ceil(total / safeLimit))
        }
    };
};

/**
 * Verify email + app password against mail server before saving a single account.
 */
export const verifyAndCreateAccount = async ({
    Model,
    name,
    email,
    appPassword,
    category,
    ownerField,
    ownerId,
    extraFields = {}
}) => {
    await ensureAccountUnique({ name, email });

    let verified;
    try {
        verified = await verifySmtpCredentials({ email, appPassword, category });
    } catch (error) {
        throw new ApiError(400, `Verification failed: ${error.message}`);
    }

    const dnsHealth = ownerField === "userId" ? await checkDomainDns(email) : null;
    const initialDnsScore = dnsHealth
        ? (dnsHealth.mx ? 5 : 0) + (dnsHealth.spf ? 5 : 0) + (dnsHealth.dmarc ? 5 : 0)
        : 0;

    const providerLimits = resolveProviderLimits(verified.category, email);

    return Model.create({
        [ownerField]: ownerId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        category: verified.category,
        appPasswordEncrypted: encryptSecret(appPassword),
        smtpConfig: verified.smtpConfig,
        imapConfig: verified.imapConfig,
        isVerified: true,
        dailyLimit: providerLimits.sending,
        dailyLimits: providerLimits,
        usage: { sentToday: 0, receivedToday: 0 },
        ...(dnsHealth ? { dnsHealth, healthScore: initialDnsScore } : {}),
        ...extraFields
    });
};

/**
 * Verify bulk import rows using bounded concurrency (5 at a time)
 * with 1 automatic retry for failed rows.
 */
export const verifyAndBulkImport = async ({
    Model,
    accounts,
    ownerField,
    ownerId,
    extraFields = {}
}) => {
    const [existingPool, existingUserAccounts] = await Promise.all([
        WarmupPool.find({}, "name email").lean(),
        EmailAccount.find({}, "name email").lean()
    ]);

    const usedEmails = new Set([
        ...existingPool.map((a) => a.email),
        ...existingUserAccounts.map((a) => a.email)
    ]);
    const usedNames = new Set([
        ...existingPool.map((a) => a.name.toLowerCase()),
        ...existingUserAccounts.map((a) => a.name.toLowerCase())
    ]);

    const uniqueRows = [];
    const skipped = [];

    const resolveUniqueName = (baseName) => {
        if (!usedNames.has(baseName.toLowerCase())) {
            return baseName;
        }
        let suffix = 1;
        let candidate = `${baseName} ${suffix}`;
        while (usedNames.has(candidate.toLowerCase())) {
            suffix += 1;
            candidate = `${baseName} ${suffix}`;
        }
        return candidate;
    };

    for (const row of accounts) {
        const cleanName = row.name.trim();
        const cleanEmail = row.email.trim().toLowerCase();

        if (usedEmails.has(cleanEmail)) {
            skipped.push({
                name: cleanName,
                email: cleanEmail,
                status: "duplicate",
                retried: false,
                reason: "Email already exists"
            });
            continue;
        }

        const uniqueName = resolveUniqueName(cleanName);

        usedEmails.add(cleanEmail);
        usedNames.add(uniqueName.toLowerCase());

        uniqueRows.push({
            name: uniqueName,
            email: cleanEmail,
            appPassword: row.appPassword,
            category: row.category
        });
    }

    const toInsert = [];
    let retriedCount = 0;
    let cursor = 0;

    const worker = async () => {
        while (cursor < uniqueRows.length) {
            const currentIndex = cursor;
            cursor += 1;
            const row = uniqueRows[currentIndex];

            const check = await verifyWithSingleRetry({
                email: row.email,
                appPassword: row.appPassword,
                category: row.category
            });

            if (check.retried) {
                retriedCount += 1;
            }

            if (!check.ok) {
                skipped.push({
                    name: row.name,
                    email: row.email,
                    status: "invalid",
                    retried: true,
                    reason: `Invalid after retry: ${check.reason}`
                });
                continue;
            }

            const dnsHealth = ownerField === "userId" ? await checkDomainDns(row.email) : null;
            const initialDnsScore = dnsHealth
                ? (dnsHealth.mx ? 5 : 0) + (dnsHealth.spf ? 5 : 0) + (dnsHealth.dmarc ? 5 : 0)
                : 0;

            const providerLimits = resolveProviderLimits(check.verified.category, row.email);

            toInsert.push({
                [ownerField]: ownerId,
                name: row.name,
                email: row.email,
                category: check.verified.category,
                appPasswordEncrypted: encryptSecret(row.appPassword),
                smtpConfig: check.verified.smtpConfig,
                imapConfig: check.verified.imapConfig,
                isVerified: true,
                dailyLimit: providerLimits.sending,
                dailyLimits: providerLimits,
                usage: { sentToday: 0, receivedToday: 0 },
                ...(dnsHealth ? { dnsHealth, healthScore: initialDnsScore } : {}),
                ...extraFields
            });
        }
    };

    const workerCount = Math.min(BULK_VERIFY_CONCURRENCY, uniqueRows.length);
    await Promise.all(Array.from({ length: workerCount }, () => worker()));

    if (toInsert.length > 0) {
        await Model.insertMany(toInsert);
    }

    return {
        insertedCount: toInsert.length,
        skippedCount: skipped.length,
        retriedCount,
        skipped
    };
};

/**
 * Fetch warm-up send & receive logs for a specific account with cursor pagination.
 */
export const fetchAccountWarmupLogs = async ({
    accountId = null,
    accountEmail,
    cursor = null,
    limit = 10,
    filter = "all"
}) => {
    const cleanEmail = accountEmail.toLowerCase();
    const orFilters = [{ senderEmail: cleanEmail }, { recipientEmail: cleanEmail }];
    if (accountId) {
        orFilters.push({ accountId });
    }

    const baseMatch = { type: "warmup", $or: orFilters };
    const sentMatch = accountId
        ? { $or: [{ senderEmail: cleanEmail }, { accountId }] }
        : { senderEmail: cleanEmail };
    const receivedMatch = {
        recipientEmail: cleanEmail,
        senderEmail: { $ne: cleanEmail },
        ...(accountId ? { accountId: { $ne: accountId } } : {})
    };

    let queryMatch = baseMatch;
    if (filter === "sent") {
        queryMatch = { type: "warmup", ...sentMatch };
    } else if (filter === "received") {
        queryMatch = { type: "warmup", ...receivedMatch };
    } else if (filter === "failed") {
        queryMatch = { ...baseMatch, status: { $in: ["failed", "bounced"] } };
    }

    const safeLimit = Math.min(50, Math.max(5, Number(limit) || 10));
    const cursorMatch = cursor ? { ...queryMatch, _id: { $lt: cursor } } : queryMatch;

    const getCounts = async () => {
        if (cursor) return undefined;
        const cacheKey = `warmup:logs:counts:${cleanEmail}`;
        const cached = await getCachedJson(cacheKey);
        if (cached) return cached;

        const agg = await EmailLog.aggregate([
            { $match: baseMatch },
            {
                $facet: {
                    all: [{ $count: "count" }],
                    sent: [{ $match: sentMatch }, { $count: "count" }],
                    received: [{ $match: receivedMatch }, { $count: "count" }],
                    failed: [
                        { $match: { status: { $in: ["failed", "bounced"] } } },
                        { $count: "count" }
                    ]
                }
            }
        ]);

        const row = agg[0] || {};
        const counts = {
            all: row.all?.[0]?.count || 0,
            sent: row.sent?.[0]?.count || 0,
            received: row.received?.[0]?.count || 0,
            failed: row.failed?.[0]?.count || 0
        };
        await setCachedJson(cacheKey, counts, 15);
        return counts;
    };

    const [rows, counts] = await Promise.all([
        EmailLog.find(cursorMatch)
            .populate("accountId", "email name")
            .sort({ _id: -1 })
            .limit(safeLimit + 1)
            .lean(),
        getCounts()
    ]);

    const hasMore = rows.length > safeLimit;
    const sliced = hasMore ? rows.slice(0, safeLimit) : rows;
    const nextCursor = hasMore && sliced.length > 0 ? String(sliced[sliced.length - 1]._id) : null;

    const logs = sliced.map((log) => {
        const sender = log.senderEmail || log.accountId?.email || "";
        const isSent = sender.toLowerCase() === cleanEmail;
        return {
            _id: log._id,
            direction: isSent ? "sent" : "received",
            senderEmail: sender,
            recipientEmail: log.recipientEmail,
            counterpartyEmail: isSent ? log.recipientEmail : sender,
            subject: log.subject,
            status: log.status,
            sentAt: log.sentAt || log.createdAt,
            deliveredAt: log.deliveredAt || null,
            errorMessage: log.errorMessage || null
        };
    });

    return {
        logs,
        pagination: {
            limit: safeLimit,
            hasMore,
            nextCursor
        },
        ...(counts ? { counts } : {})
    };
};
