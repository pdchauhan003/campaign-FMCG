import { Worker } from "bullmq";
import nodemailer from "nodemailer";
import { getBullRedisConnection } from "../queues/warmupQueue.js";
import Campaign from "../models/mongodb/Campaign.js";
import EmailAccount from "../models/mongodb/EmailAccount.js";
import Lead from "../models/mongodb/Lead.js";
import EmailLog from "../models/mongodb/EmailLog.js";
import { decryptSecret } from "../assets/security/encryption.js";
import { getIO } from "../config/socketConnection.js";

let campaignWorker = null;

const replaceMergeTags = (text = "", lead = {}) => {
    return text
        .replace(/\{\{\s*name\s*\}\}/gi, lead.name || "there")
        .replace(/\{\{\s*email\s*\}\}/gi, lead.email || "")
        .replace(/\{\{\s*company\s*\}\}/gi, lead.company || "")
        .replace(/\{\{\s*country\s*\}\}/gi, lead.country || "");
};

const buildSenderAssignments = (campaign, accounts, leads) => {
    const assignments = [];
    if (accounts.length === 0 || leads.length === 0) return assignments;

    if (campaign.distributionMode === "manual" && campaign.manualDistribution?.length > 0) {
        const accountMap = new Map(accounts.map((a) => [String(a._id), a]));
        let leadIndex = 0;

        for (const item of campaign.manualDistribution) {
            const account = accountMap.get(String(item.accountId));
            if (!account) continue;

            for (let c = 0; c < item.leadCount && leadIndex < leads.length; c++) {
                assignments.push({ account, lead: leads[leadIndex] });
                leadIndex += 1;
            }
        }
    } else {
        leads.forEach((lead, idx) => {
            assignments.push({ account: accounts[idx % accounts.length], lead });
        });
    }

    return assignments;
};

const dispatchCampaignJob = async (campaignId) => {
    const campaign = await Campaign.findById(campaignId);
    if (!campaign || !["running", "scheduled"].includes(campaign.status)) {
        return;
    }

    if (campaign.status === "scheduled") {
        campaign.status = "running";
        await campaign.save();
    }

    const [accounts, leads] = await Promise.all([
        EmailAccount.find({
            _id: { $in: campaign.accountIds },
            userId: campaign.userId,
            isVerified: true
        }).select("+appPasswordEncrypted"),
        Lead.find({
            _id: { $in: campaign.leadIds },
            userId: campaign.userId,
            isTrashed: false,
            status: { $nin: ["unsubscribed", "bounced"] }
        }).lean()
    ]);

    const assignments = buildSenderAssignments(campaign, accounts, leads);
    const maxDaily = campaign.schedule?.maxDailyEmails || 30;
    const batch = assignments.slice(0, maxDaily);

    const subjectTemplate = campaign.initialEmail?.subject || campaign.name;
    const bodyTemplate = campaign.initialEmail?.bodyHtml || "<p>Hello {{name}}</p>";

    let sentCount = 0;
    let deliveredCount = 0;
    let failedCount = 0;

    for (const { account, lead } of batch) {
        const freshCampaign = await Campaign.findById(campaign._id).select("status");
        if (!freshCampaign || freshCampaign.status !== "running") break;

        const reserved = await EmailAccount.findOneAndUpdate(
            {
                _id: account._id,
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
        if (!reserved) continue;

        try {
            const appPassword = decryptSecret(account.appPasswordEncrypted);
            const transporter = nodemailer.createTransport({
                host: account.smtpConfig.host,
                port: account.smtpConfig.port,
                secure: account.smtpConfig.secure,
                auth: { user: account.email, pass: appPassword },
                connectionTimeout: 10000,
                greetingTimeout: 10000
            });

            const subject = replaceMergeTags(subjectTemplate, lead);
            const html = replaceMergeTags(bodyTemplate, lead);

            const info = await transporter.sendMail({
                from: `${account.name} <${account.email}>`,
                to: lead.email,
                subject,
                html
            });

            const now = new Date();
            sentCount += 1;
            deliveredCount += 1;

            await EmailLog.create({
                userId: campaign.userId,
                campaignId: campaign._id,
                accountId: account._id,
                leadId: lead._id,
                type: "campaign",
                senderEmail: account.email,
                recipientEmail: lead.email,
                subject,
                status: "delivered",
                messageId: info.messageId,
                smtpResponse: info.response,
                sentAt: now,
                deliveredAt: now
            });

            await Lead.updateOne(
                { _id: lead._id, status: "new" },
                { $set: { status: "contacted" } }
            );
        } catch (err) {
            failedCount += 1;
            await EmailLog.create({
                userId: campaign.userId,
                campaignId: campaign._id,
                accountId: account._id,
                leadId: lead._id,
                type: "campaign",
                senderEmail: account.email,
                recipientEmail: lead.email,
                subject: subjectTemplate,
                status: "failed",
                sentAt: new Date(),
                errorMessage: err.message
            });
        }
    }

    const updated = await Campaign.findByIdAndUpdate(
        campaign._id,
        {
            $inc: {
                "stats.sentCount": sentCount,
                "stats.deliveredCount": deliveredCount,
                "stats.failedCount": failedCount
            },
            $set: {
                status: "completed",
                completedAt: new Date()
            }
        },
        { new: true }
    );

    if (updated) {
        try {
            getIO()
                .to(`user:${updated.userId}`)
                .emit("campaign:progress", {
                    campaignId: updated._id,
                    status: updated.status,
                    stats: updated.stats
                });
        } catch {
            // Socket.IO not initialized in standalone worker tests
        }
    }
};

export const startCampaignWorker = () => {
    if (campaignWorker) return campaignWorker;

    campaignWorker = new Worker(
        "campaign-queue",
        async (job) => {
            await dispatchCampaignJob(job.data.campaignId);
        },
        {
            connection: getBullRedisConnection(),
            concurrency: 2
        }
    );

    campaignWorker.on("failed", (job, err) => {
        console.error(`Campaign job ${job?.id} failed:`, err.message);
    });

    return campaignWorker;
};

export const stopCampaignWorker = async () => {
    if (campaignWorker) {
        await campaignWorker.close();
        campaignWorker = null;
    }
};
