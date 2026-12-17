import mongoose from "mongoose";

const followUpStepSchema = new mongoose.Schema(
    {
        templateId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Template",
            default: null
        },
        name: {
            type: String,
            trim: true,
            default: "Follow-up"
        },
        subject: {
            type: String,
            trim: true,
            default: ""
        },
        bodyHtml: {
            type: String,
            default: ""
        },
        delayDays: {
            type: Number,
            default: 1,
            min: 0
        },
        sameThread: {
            type: Boolean,
            default: true
        },
        condition: {
            type: String,
            enum: ["no_reply", "always"],
            default: "no_reply"
        }
    },
    { _id: false }
);

const manualDistributionSchema = new mongoose.Schema(
    {
        accountId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "EmailAccount",
            required: true
        },
        leadCount: {
            type: Number,
            required: true,
            min: 0
        }
    },
    { _id: false }
);

const campaignSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100
        },
        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },
        category: {
            type: String,
            enum: [
                "cold-outreach",
                "follow-up",
                "newsletter",
                "promotional",
                "transactional",
                "welcome-series",
                "general",
                "other"
            ],
            default: "cold-outreach",
            index: true
        },
        tags: {
            type: [String],
            default: []
        },
        status: {
            type: String,
            enum: ["draft", "scheduled", "running", "paused", "stopped", "completed", "failed"],
            default: "draft",
            index: true
        },
        currentStep: {
            type: Number,
            min: 1,
            max: 7,
            default: 1
        },
        campaignType: {
            type: String,
            enum: ["single", "with_follow_ups"],
            default: "single"
        },
        templateMode: {
            type: String,
            enum: ["single", "ab_test"],
            default: "single"
        },
        mainTemplateId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Template",
            default: null
        },
        initialEmail: {
            name: { type: String, trim: true, default: "Initial Email" },
            subject: { type: String, trim: true, default: "" },
            bodyHtml: { type: String, default: "" },
            category: { type: String, trim: true, default: "general" }
        },
        followUpTemplates: {
            type: [followUpStepSchema],
            default: []
        },
        stopOnReply: {
            type: Boolean,
            default: true
        },
        accountIds: {
            type: [{ type: mongoose.Schema.Types.ObjectId, ref: "EmailAccount" }],
            default: []
        },
        leadIds: {
            type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Lead" }],
            default: []
        },
        recipientCount: {
            type: Number,
            default: 0
        },
        distributionMode: {
            type: String,
            enum: ["round_robin", "manual"],
            default: "round_robin"
        },
        manualDistribution: {
            type: [manualDistributionSchema],
            default: []
        },
        schedule: {
            mode: {
                type: String,
                enum: ["instant", "scheduled"],
                default: "instant"
            },
            speedProfile: {
                type: String,
                enum: ["safe", "standard", "aggressive"],
                default: "standard"
            },
            timezone: {
                type: String,
                default: "Asia/Kolkata"
            },
            startDate: { type: Date, default: null },
            endDate: { type: Date, default: null },
            startTime: { type: String, default: "09:00" },
            endTime: { type: String, default: "18:00" },
            sendDays: {
                type: [String],
                default: [
                    "monday",
                    "tuesday",
                    "wednesday",
                    "thursday",
                    "friday",
                    "saturday",
                    "sunday"
                ]
            },
            sendDelaySeconds: { type: Number, default: 180, min: 5 },
            sendGapMinMs: { type: Number, default: 120000 },
            sendGapMaxMs: { type: Number, default: 300000 },
            maxDailyEmails: { type: Number, default: 30, min: 1 },
            autoExtendEndDate: { type: Boolean, default: true }
        },
        completedAt: {
            type: Date,
            default: null
        },
        stats: {
            totalLeads: { type: Number, default: 0 },
            sentCount: { type: Number, default: 0 },
            deliveredCount: { type: Number, default: 0 },
            bouncedCount: { type: Number, default: 0 },
            failedCount: { type: Number, default: 0 },
            retryingCount: { type: Number, default: 0 },
            repliedCount: { type: Number, default: 0 },
            skippedCount: { type: Number, default: 0 }
        },
        followUpStats: {
            sentCount: { type: Number, default: 0 },
            deliveredCount: { type: Number, default: 0 },
            failedCount: { type: Number, default: 0 },
            bouncedCount: { type: Number, default: 0 }
        }
    },
    {
        timestamps: true
    }
);

campaignSchema.index({ userId: 1, status: 1, createdAt: -1 });
campaignSchema.index({ userId: 1, category: 1, createdAt: -1 });

const Campaign = mongoose.model("Campaign", campaignSchema);
export default Campaign;
