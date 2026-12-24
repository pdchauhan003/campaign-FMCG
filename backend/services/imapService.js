import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";
import EmailAccount from "../models/mongodb/EmailAccount.js";
import WarmupPool from "../models/mongodb/WarmupPool.js";
import EmailLog from "../models/mongodb/EmailLog.js";
import { decryptSecret } from "../assets/security/encryption.js";
import { calculateHealthScore, emitHealthUpdate } from "./warmupService.js";

const SPAM_FOLDERS = ["[Gmail]/Spam", "Junk", "Junk E-mail", "Bulk Mail", "Spam"];
const POOL_REPLY_BODIES = [
    "Thanks for the update, got your message!",
    "Received, thank you. Will follow up soon.",
    "Appreciate the note, everything looks good on my end."
];
const SENDER_REPLY_BACK_BODIES = [
    "Sounds great, thank you for confirming!",
    "Got it, appreciate the quick response."
];

const buildMessageIdVariants = (msgId = "") => {
    const clean = String(msgId).trim();
    if (!clean) return [];
    const bare = clean.replace(/^<|>$/g, "");
    return Array.from(new Set([clean, bare, `<${bare}>`]));
};

const findWarmupLogByMessageId = (msgId, statusFilter) => {
    const variants = buildMessageIdVariants(msgId);
    if (variants.length === 0) return null;
    return EmailLog.findOne({
        messageId: { $in: variants },
        type: "warmup",
        ...(statusFilter ? { status: statusFilter } : {})
    });
};

const sendReplyEmail = async (mailbox, originalFrom, originalSubject, originalMessageId, isPool) => {
    if (!mailbox.smtpConfig?.host) return null;
    const appPassword = decryptSecret(mailbox.appPasswordEncrypted);

    const transporter = nodemailer.createTransport({
        host: mailbox.smtpConfig.host,
        port: mailbox.smtpConfig.port,
        secure: mailbox.smtpConfig.secure,
        auth: { user: mailbox.email, pass: appPassword },
        connectionTimeout: 10000,
        greetingTimeout: 10000
    });

    const bodies = isPool ? POOL_REPLY_BODIES : SENDER_REPLY_BACK_BODIES;
    const body = bodies[Math.floor(Math.random() * bodies.length)];
    const subject = originalSubject?.startsWith("Re:")
        ? originalSubject
        : `Re: ${originalSubject || "Warm-up"}`;

    const info = await transporter.sendMail({
        from: `${mailbox.name} <${mailbox.email}>`,
        to: originalFrom,
        subject,
        text: body,
        inReplyTo: originalMessageId,
        references: originalMessageId
    });

    return { info, subject };
};

const updateSenderHealth = async (accountId, incFields) => {
    if (!accountId) return;
    const updated = await EmailAccount.findByIdAndUpdate(
        accountId,
        { $inc: incFields },
        { new: true }
    );
    if (!updated) return;

    updated.healthScore = calculateHealthScore(updated.warmupStats, updated.dnsHealth);
    await updated.save();
    emitHealthUpdate(updated);
};

const inspectMailbox = async (mailbox, mailboxType) => {
    if (!mailbox.imapConfig?.host || !mailbox.appPasswordEncrypted) return;

    const appPassword = decryptSecret(mailbox.appPasswordEncrypted);
    const client = new ImapFlow({
        host: mailbox.imapConfig.host,
        port: mailbox.imapConfig.port || 993,
        secure: mailbox.imapConfig.secure !== false,
        auth: { user: mailbox.email, pass: appPassword },
        connectionTimeout: 10000,
        greetingTimeout: 10000,
        socketTimeout: 15000,
        logger: false
    });

    try {
        await client.connect();

        // 1. Rescue any warm-up emails found in Spam/Junk folders
        const folders = await client.list();
        const folderNames = new Set(folders.map((f) => f.path));

        for (const spamPath of SPAM_FOLDERS) {
            if (!folderNames.has(spamPath)) continue;

            const lock = await client.getMailboxLock(spamPath);
            try {
                const uids = await client.search({ seen: false }, { uid: true });
                if (uids.length === 0) continue;

                for await (const msg of client.fetch(uids.slice(-20), { envelope: true, uid: true })) {
                    const msgId = msg.envelope?.messageId;
                    if (!msgId) continue;

                    const log = await findWarmupLogByMessageId(msgId);
                    if (!log) continue;

                    await client.messageMove(msg.uid, "INBOX", { uid: true });
                    await EmailLog.updateOne(
                        { _id: log._id },
                        { $set: { status: "delivered", deliveredAt: new Date() } }
                    );

                    if (log.accountId) {
                        await updateSenderHealth(log.accountId, { "warmupStats.spamRescuedCount": 1 });
                    }
                    if (log.targetAccountId) {
                        await updateSenderHealth(log.targetAccountId, { "warmupStats.spamRescuedCount": 1 });
                    }
                }
            } finally {
                lock.release();
            }
        }

        // 2. Process INBOX replies according to communication rules:
        //    - Pool receiving from Sender (depth 0) -> Pool replies to Sender (creates depth 1 log)
        //    - Sender receiving reply from Pool (depth 1) -> Sender replies back once (depth 2, then stops)
        //    - Pool receiving from Pool (depth 0) -> Pool replies to Pool (depth 1)
        const inboxLock = await client.getMailboxLock("INBOX");
        try {
            const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
            const recentUids = await client.search({ since: twoDaysAgo }, { uid: true });
            if (recentUids.length > 0) {
                for await (const msg of client.fetch(recentUids.slice(-30), { envelope: true, uid: true })) {
                    const msgId = msg.envelope?.messageId;
                    if (!msgId) continue;

                    const log = await findWarmupLogByMessageId(msgId, { $in: ["sent", "delivered"] });
                    if (!log) continue;

                    await client.messageFlagsAdd(msg.uid, ["\\Seen", "\\Flagged"], { uid: true });

                    const senderAddress = msg.envelope?.from?.[0]?.address;
                    const depth = log.threadDepth ?? 0;

                    // Prevent infinite reply loops (max depth 2) and block Sender -> Sender
                    const canPoolReply = mailboxType === "pool" && depth === 0;
                    const canSenderReplyBack =
                        mailboxType === "sender" && log.senderType === "pool" && depth === 1;

                    let replyResult = null;
                    if (senderAddress && (canPoolReply || canSenderReplyBack)) {
                        replyResult = await sendReplyEmail(
                            mailbox,
                            senderAddress,
                            msg.envelope?.subject,
                            msgId,
                            mailboxType === "pool"
                        );
                    }

                    await EmailLog.updateOne(
                        { _id: log._id },
                        {
                            $set: {
                                status: "replied",
                                deliveredAt: log.deliveredAt || new Date()
                            }
                        }
                    );

                    const now = new Date();
                    if (replyResult?.info?.messageId) {
                        await EmailLog.create({
                            userId: mailboxType === "sender" ? mailbox.userId : null,
                            accountId: mailboxType === "sender" ? mailbox._id : null,
                            poolId: mailboxType === "pool" ? mailbox._id : null,
                            targetAccountId:
                                mailboxType === "pool" && log.senderType === "sender"
                                    ? log.accountId
                                    : null,
                            senderType: mailboxType,
                            threadDepth: depth + 1,
                            type: "warmup",
                            senderEmail: mailbox.email,
                            recipientEmail: senderAddress.toLowerCase(),
                            subject: replyResult.subject,
                            status: "sent",
                            messageId: replyResult.info.messageId,
                            smtpResponse: replyResult.info.response,
                            sentAt: now,
                            deliveredAt: now
                        });
                    }

                    if (mailboxType === "pool" && log.senderType === "sender" && log.accountId) {
                        await updateSenderHealth(log.accountId, {
                            "warmupStats.repliedCount": 1,
                            "warmupStats.receivedCount": 1
                        });
                    } else if (mailboxType === "sender") {
                        await updateSenderHealth(mailbox._id, {
                            "warmupStats.receivedCount": 1,
                            ...(replyResult ? { "warmupStats.sentCount": 1 } : {})
                        });
                    }
                }
            }
        } finally {
            inboxLock.release();
        }
    } catch {
        // Ignore transient IMAP connection failures for individual mailboxes
    } finally {
        try {
            await Promise.race([
                client.logout(),
                new Promise((resolve) => setTimeout(resolve, 3000))
            ]);
        } catch {
            // Already closed
        }
        try {
            client.close();
        } catch {
            // Ignore close errors
        }
    }
};

const inspectMailboxWithTimeout = (mailbox, mailboxType, timeoutMs = 25000) =>
    Promise.race([
        inspectMailbox(mailbox, mailboxType),
        new Promise((resolve) => setTimeout(resolve, timeoutMs))
    ]);

/**
 * Check active Warmup Pool and Sender mailboxes via IMAP.
 */
export const runImapCheckCycle = async () => {
    const [poolBoxes, senderBoxes] = await Promise.all([
        WarmupPool.find({ activity: "active", isVerified: true })
            .select("+appPasswordEncrypted")
            .limit(15)
            .lean(),
        EmailAccount.find({ activity: { $in: ["active", "completed"] }, isVerified: true })
            .select("+appPasswordEncrypted")
            .limit(15)
            .lean()
    ]);

    await Promise.allSettled(poolBoxes.map((poolBox) => inspectMailboxWithTimeout(poolBox, "pool")));
    await Promise.allSettled(
        senderBoxes.map((senderBox) => inspectMailboxWithTimeout(senderBox, "sender"))
    );
};
