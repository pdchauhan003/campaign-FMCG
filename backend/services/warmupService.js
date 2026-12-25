import nodemailer from "nodemailer";
import EmailAccount from "../models/mongodb/EmailAccount.js";
import WarmupPool from "../models/mongodb/WarmupPool.js";
import EmailLog from "../models/mongodb/EmailLog.js";
import { decryptSecret } from "../assets/security/encryption.js";
import { getIO } from "../config/socketConnection.js";
import { checkDomainDns } from "../utils/dnsHelper.js";

const WARMUP_TOPICS = [
    {
        subject: "Quick follow-up on our schedule",
        body: "Hi, just checking in on our meeting time for this week. Let me know what works best."
    },
    {
        subject: "Project notes & next steps",
        body: "Hello, I wanted to share a brief update on the project timeline. Everything is on track."
    },
    {
        subject: "Checking in on the document",
        body: "Hi there, did you get a chance to review the notes I sent earlier? Looking forward to your thoughts."
    },
    {
        subject: "Weekly sync confirmation",
        body: "Hello, confirming our quick call for tomorrow morning. Please let me know if you need to reschedule."
    }
];

const NETWORK_ERROR_CODES = new Set([
    "ETIMEDOUT",
    "ECONNREFUSED",
    "ECONNRESET",
    "ECONNABORTED",
    "ENOTFOUND",
    "EHOSTUNREACH",
    "ENETUNREACH",
    "EAI_AGAIN",
    "ESOCKET",
    "EPIPE",
    "EDNS"
]);

/**
 * Returns true for transient network/connectivity errors that should not penalize healthScore.
 * Genuine SMTP/auth/delivery rejections (e.g., 535, 550, EAUTH) return false so they impact healthScore.
 */
const isNetworkConnectionError = (error) => {
    const code = String(error?.code || "").toUpperCase();
    const responseCode = Number(error?.responseCode || 0);

    if (responseCode >= 500 || code === "EAUTH") {
        return false;
    }

    if (NETWORK_ERROR_CODES.has(code)) {
        return true;
    }

    const msg = String(error?.message || "");
    return /timeout|timed out|connection closed|greeting never received|socket hang up|network|tls handshake|getaddrinfo|temporary failure|ETIMEDOUT|ECONNREFUSED|ECONNRESET|ECONNABORTED|ENOTFOUND|EHOSTUNREACH|ENETUNREACH|ESOCKET|EAI_AGAIN|EPIPE/i.test(
        msg
    );
};

/**
 * Calculate 0-100 health score from DNS authentication and warm-up signals.
 * - DNS (MX + SPF + DMARC): up to 15 pts
 * - Sent: up to 30 pts | Received: up to 25 pts
 * - Replied: up to 20 pts | Spam Rescued: up to 10 pts
 * Accounts with health >= 70 are marked ready for campaigns.
 * Accounts reaching 100 are automatically marked completed.
 */
export const calculateHealthScore = (stats = {}, dnsHealth = {}) => {
    const sent = stats.sentCount || 0;
    const received = stats.receivedCount || 0;
    const replied = stats.repliedCount || 0;
    const rescued = stats.spamRescuedCount || 0;
    const bounced = stats.bouncedCount || 0;

    const dnsPoints =
        (dnsHealth?.mx ? 5 : 0) +
        (dnsHealth?.spf ? 5 : 0) +
        (dnsHealth?.dmarc ? 5 : 0);

    const positivePoints =
        dnsPoints +
        Math.min(sent * 2, 30) +
        Math.min(received * 2, 25) +
        Math.min(replied * 3, 20) +
        Math.min(rescued * 2, 10);
    const penalty = Math.min(bounced * 5, 30);

    return Math.max(0, Math.min(100, positivePoints - penalty));
};

/**
 * Sender -> Pool only.
 * Sender accounts NEVER email other Sender accounts.
 * Returns up to `maxRecipients` distinct active pool accounts so adding
 * more Warm-up Pool accounts genuinely scales warm-up throughput.
 */
export const selectPoolRecipientsForSender = async (maxRecipients = 3) => {
    const poolCandidates = await WarmupPool.find({
        activity: "active",
        isVerified: true,
        $expr: {
            $lt: [
                { $ifNull: ["$usage.receivedToday", { $ifNull: ["$receivedToday", 0] }] },
                { $ifNull: ["$dailyLimits.receiving", { $ifNull: ["$dailyLimit", 30] }] }
            ]
        }
    })
        .select("name email category")
        .limit(30)
        .lean();

    if (poolCandidates.length === 0) return [];
    const shuffled = [...poolCandidates].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, maxRecipients);
};

export const selectPoolRecipientForSender = async () => {
    const [first] = await selectPoolRecipientsForSender(1);
    return first || null;
};

/**
 * Pool -> Pool (excluding itself) for legitimate pool-to-pool testing.
 */
export const selectPoolRecipientForPool = async (poolSenderId) => {
    const poolCandidates = await WarmupPool.find({
        _id: { $ne: poolSenderId },
        activity: "active",
        isVerified: true,
        $expr: {
            $lt: [
                { $ifNull: ["$usage.receivedToday", { $ifNull: ["$receivedToday", 0] }] },
                { $ifNull: ["$dailyLimits.receiving", { $ifNull: ["$dailyLimit", 30] }] }
            ]
        }
    })
        .select("name email category")
        .limit(30)
        .lean();

    if (poolCandidates.length === 0) return null;
    return poolCandidates[Math.floor(Math.random() * poolCandidates.length)];
};

const sendWarmupEmail = async (sender, recipient) => {
    const appPassword = decryptSecret(sender.appPasswordEncrypted);
    const topic = WARMUP_TOPICS[Math.floor(Math.random() * WARMUP_TOPICS.length)];

    const transporter = nodemailer.createTransport({
        host: sender.smtpConfig.host,
        port: sender.smtpConfig.port,
        secure: sender.smtpConfig.secure,
        auth: {
            user: sender.email,
            pass: appPassword
        },
        connectionTimeout: 10000,
        greetingTimeout: 10000
    });

    const info = await transporter.sendMail({
        from: `${sender.name} <${sender.email}>`,
        to: recipient.email,
        subject: topic.subject,
        text: topic.body
    });

    return { info, subject: topic.subject };
};

/**
 * Emit live health update to the account owner's Socket.IO room.
 */
export const emitHealthUpdate = (account) => {
    try {
        getIO()
            .to(`user:${account.userId}`)
            .emit("warmup:health", {
                accountId: account._id,
                healthScore: account.healthScore,
                activity: account.activity,
                isCampaignReady: account.isCampaignReady
            });
    } catch {
        // Socket.IO may not be initialized in standalone worker tests
    }
};

/**
 * Run one warm-up cycle:
 * 1. Sender Accounts -> Warmup Pool Accounts
 * 2. Warmup Pool Accounts -> Other Warmup Pool Accounts
 */
export const runWarmupCycle = async () => {
    // Reset daily counters if any active account hasn't been reset today
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    await Promise.all([
        EmailAccount.updateMany(
            {
                $or: [{ sentToday: { $gt: 0 } }, { "usage.sentToday": { $gt: 0 } }, { "usage.receivedToday": { $gt: 0 } }],
                updatedAt: { $lt: startOfToday }
            },
            { $set: { sentToday: 0, "usage.sentToday": 0, "usage.receivedToday": 0 } }
        ),
        WarmupPool.updateMany(
            {
                $or: [
                    { sentToday: { $gt: 0 } },
                    { receivedToday: { $gt: 0 } },
                    { "usage.sentToday": { $gt: 0 } },
                    { "usage.receivedToday": { $gt: 0 } }
                ],
                updatedAt: { $lt: startOfToday }
            },
            { $set: { sentToday: 0, receivedToday: 0, "usage.sentToday": 0, "usage.receivedToday": 0 } }
        )
    ]);

    // 1. Sender -> Pool (continue warming even after 100% unless manually paused)
    // Enforce strict 20-minute (19m) per-account cooldown so restarts/retries never burst
    const cooldownCutoff = new Date(Date.now() - 19 * 60 * 1000);
    const activeSenders = await EmailAccount.find({
        activity: { $in: ["active", "completed"] },
        isVerified: true,
        $expr: {
            $lt: [
                { $ifNull: ["$usage.sentToday", { $ifNull: ["$sentToday", 0] }] },
                { $ifNull: ["$dailyLimits.sending", { $ifNull: ["$dailyLimit", 20] }] }
            ]
        },
        $or: [{ lastCheckedAt: null }, { lastCheckedAt: { $lte: cooldownCutoff } }]
    })
        .select("+appPasswordEncrypted")
        .limit(20);

    for (const sender of activeSenders) {
        // Re-check DNS once if all flags were false (e.g. transient DNS failure on creation)
        if (!sender.dnsHealth?.mx && !sender.dnsHealth?.spf && !sender.dnsHealth?.dmarc) {
            try {
                const refreshedDns = await checkDomainDns(sender.email);
                if (refreshedDns.mx || refreshedDns.spf || refreshedDns.dmarc) {
                    sender.dnsHealth = refreshedDns;
                    sender.healthScore = calculateHealthScore(sender.warmupStats, refreshedDns);
                    await sender.save();
                    emitHealthUpdate(sender);
                }
            } catch {
                // Ignore transient DNS lookup errors
            }
        }
        const recipient = await selectPoolRecipientForSender();
        if (!recipient) continue;

        const reserved = await EmailAccount.findOneAndUpdate(
            {
                _id: sender._id,
                $expr: {
                    $lt: [
                        { $ifNull: ["$usage.sentToday", { $ifNull: ["$sentToday", 0] }] },
                        { $ifNull: ["$dailyLimits.sending", { $ifNull: ["$dailyLimit", 20] }] }
                    ]
                },
                $or: [{ lastCheckedAt: null }, { lastCheckedAt: { $lte: cooldownCutoff } }]
            },
            {
                $inc: { sentToday: 1, "usage.sentToday": 1, "warmupStats.sentCount": 1 },
                $set: { lastCheckedAt: new Date() }
            },
            { new: true }
        );
        if (!reserved) continue;

        try {
            const { info, subject } = await sendWarmupEmail(sender, recipient);
            const now = new Date();

            await EmailLog.create({
                userId: sender.userId,
                accountId: sender._id,
                senderType: "sender",
                threadDepth: 0,
                type: "warmup",
                senderEmail: sender.email,
                recipientEmail: recipient.email,
                subject,
                status: "sent",
                messageId: info.messageId,
                smtpResponse: info.response,
                sentAt: now,
                deliveredAt: now
            });

            await WarmupPool.updateOne(
                { _id: recipient._id },
                { $inc: { receivedToday: 1, "usage.receivedToday": 1 } }
            );

            // Gradually recover from past bounce penalties on successful sends
            if ((reserved.warmupStats?.bouncedCount || 0) > 0) {
                reserved.warmupStats.bouncedCount = Math.max(
                    0,
                    reserved.warmupStats.bouncedCount - 1
                );
            }

            reserved.healthScore = calculateHealthScore(reserved.warmupStats, reserved.dnsHealth);
            await reserved.save();
            emitHealthUpdate(reserved);
        } catch (error) {
            const isNetworkError = isNetworkConnectionError(error);
            const updated = await EmailAccount.findById(sender._id);

            if (updated) {
                updated.warmupStats = updated.warmupStats || {};
                updated.warmupStats.sentCount = Math.max(
                    0,
                    (updated.warmupStats.sentCount || 0) - 1
                );

                if (isNetworkError) {
                    updated.sentToday = Math.max(0, (updated.sentToday || 0) - 1);
                    updated.usage = updated.usage || {};
                    updated.usage.sentToday = Math.max(0, (updated.usage.sentToday || 0) - 1);
                } else {
                    updated.warmupStats.bouncedCount =
                        (updated.warmupStats.bouncedCount || 0) + 1;
                    updated.healthScore = calculateHealthScore(
                        updated.warmupStats,
                        updated.dnsHealth
                    );
                }

                await updated.save();
                if (!isNetworkError) {
                    emitHealthUpdate(updated);
                }
            }

            await EmailLog.create({
                userId: sender.userId,
                accountId: sender._id,
                senderType: "sender",
                threadDepth: 0,
                type: "warmup",
                senderEmail: sender.email,
                recipientEmail: recipient.email,
                subject: "Warm-up send failed",
                status: "failed",
                sentAt: new Date(),
                errorMessage: error.message
            });
        }
    }

    // 2. Pool -> Pool
    const activePoolSenders = await WarmupPool.find({
        activity: "active",
        isVerified: true,
        $expr: {
            $lt: [
                { $ifNull: ["$usage.sentToday", { $ifNull: ["$sentToday", 0] }] },
                { $ifNull: ["$dailyLimits.sending", { $ifNull: ["$dailyLimit", 20] }] }
            ]
        }
    })
        .select("+appPasswordEncrypted")
        .limit(10);

    for (const poolSender of activePoolSenders) {
        const poolRecipient = await selectPoolRecipientForPool(poolSender._id);
        if (!poolRecipient) continue;

        const reservedPool = await WarmupPool.findOneAndUpdate(
            {
                _id: poolSender._id,
                $expr: {
                    $lt: [
                        { $ifNull: ["$usage.sentToday", { $ifNull: ["$sentToday", 0] }] },
                        { $ifNull: ["$dailyLimits.sending", { $ifNull: ["$dailyLimit", 20] }] }
                    ]
                }
            },
            { $inc: { sentToday: 1, "usage.sentToday": 1 } },
            { new: true }
        );
        if (!reservedPool) continue;

        try {
            const { info, subject } = await sendWarmupEmail(poolSender, poolRecipient);
            const now = new Date();

            await EmailLog.create({
                poolId: poolSender._id,
                senderType: "pool",
                threadDepth: 0,
                type: "warmup",
                senderEmail: poolSender.email,
                recipientEmail: poolRecipient.email,
                subject,
                status: "sent",
                messageId: info.messageId,
                smtpResponse: info.response,
                sentAt: now,
                deliveredAt: now
            });

            await WarmupPool.updateOne(
                { _id: poolRecipient._id },
                { $inc: { receivedToday: 1, "usage.receivedToday": 1 } }
            );
        } catch (error) {
            await EmailLog.create({
                poolId: poolSender._id,
                senderType: "pool",
                threadDepth: 0,
                type: "warmup",
                senderEmail: poolSender.email,
                recipientEmail: poolRecipient.email,
                subject: "Pool warm-up send failed",
                status: "failed",
                sentAt: new Date(),
                errorMessage: error.message
            });
        }
    }
};
