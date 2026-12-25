import mongoose from "mongoose";

const emailLogSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
            index: true
        },
        campaignId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Campaign",
            default: null,
            index: true
        },
        accountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "EmailAccount",
            default: null,
            index: true
        },
        poolId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "WarmupPool",
            default: null,
            index: true
        },
        targetAccountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "EmailAccount",
            default: null
        },
        senderType: {
            type: String,
            enum: ["sender", "pool"],
            default: "sender"
        },
        threadDepth: {
            type: Number,
            default: 0
        },
        leadId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Lead",
            default: null
        },
        type: {
            type: String,
            enum: ["campaign", "followup", "warmup"],
            required: true,
            index: true
        },
        senderEmail: {
            type: String,
            lowercase: true,
            trim: true,
            default: ""
        },
        recipientEmail: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },
        subject: {
            type: String,
            default: ""
        },
        status: {
            type: String,
            enum: ["queued", "sent", "delivered", "bounced", "replied", "failed"],
            default: "queued",
            index: true
        },
        messageId: {
            type: String,
            default: null,
            index: true
        },
        smtpResponse: {
            type: String,
            default: null
        },
        errorMessage: {
            type: String,
            default: null
        },
        sentAt: {
            type: Date,
            default: null
        },
        deliveredAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

emailLogSchema.index({ campaignId: 1, status: 1, createdAt: -1 });
emailLogSchema.index({ accountId: 1, type: 1, createdAt: -1 });
emailLogSchema.index({ recipientEmail: 1, type: 1, createdAt: -1 });
emailLogSchema.index({ senderEmail: 1, type: 1, createdAt: -1 });
emailLogSchema.index({ userId: 1, type: 1, createdAt: -1 });

const EmailLog = mongoose.model("EmailLog", emailLogSchema);
export default EmailLog;
