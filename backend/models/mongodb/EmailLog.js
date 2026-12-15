import mongoose from "mongoose";

const emailLogSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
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
            required: true,
            index: true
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
        }
    },
    {
        timestamps: true
    }
);

emailLogSchema.index({ campaignId: 1, status: 1, createdAt: -1 });
emailLogSchema.index({ accountId: 1, type: 1, createdAt: -1 });

const EmailLog = mongoose.model("EmailLog", emailLogSchema);
export default EmailLog;
