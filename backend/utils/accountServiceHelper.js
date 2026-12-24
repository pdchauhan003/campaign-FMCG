import WarmupPool from "../models/mongodb/WarmupPool.js";
import EmailAccount from "../models/mongodb/EmailAccount.js";
import EmailLog from "../models/mongodb/EmailLog.js";
import { encryptSecret } from "../assets/security/encryption.js";
import { verifySmtpCredentials } from "./smtpHelper.js";
import { checkDomainDns } from "./dnsHelper.js";
import { ensureAccountUnique, escapeRegex } from "./accountUniqueness.js";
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

    return Model.create({
        [ownerField]: ownerId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        category: verified.category,
        appPasswordEncrypted: encryptSecret(appPassword),
        smtpConfig: verified.smtpConfig,
        imapConfig: verified.imapConfig,
        isVerified: true,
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

            toInsert.push({
                [ownerField]: ownerId,
                name: row.name,
                email: row.email,
                category: check.verified.category,
                appPasswordEncrypted: encryptSecret(row.appPassword),
                smtpConfig: check.verified.smtpConfig,
                imapConfig: check.verified.imapConfig,
                isVerified: true,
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
 * Fetch warm-up send & receive logs for a specific account.
 */
export const fetchAccountWarmupLogs = async ({ accountId = null, accountEmail }) => {
    const cleanEmail = accountEmail.toLowerCase();
    const orFilters = [{ senderEmail: cleanEmail }, { recipientEmail: cleanEmail }];
    if (accountId) {
        orFilters.push({ accountId });
    }

    const logs = await EmailLog.find({
        type: "warmup",
        $or: orFilters
    })
        .populate("accountId", "email name")
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

    return logs.map((log) => {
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
};
