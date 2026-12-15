import mongoose from "mongoose";

const followUpStepSchema = new mongoose.Schema(
    {
        templateId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Template",
            required: true
        },
        delayDays: {
            type: Number,
            default: 2,
            min: 0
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
            min: 1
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
            trim: true
        },
        category: {
            type: String,
            trim: true,
            default: "general"
        },
        tags: {
            type: [String],
            default: []
        },
        status: {
            type: String,
            enum: ["draft", "scheduled", "running", "paused", "completed", "failed"],
            default: "draft",
            index: true
        },
        currentStep: {
            type: Number,
            min: 1,
            max: 9,
            default: 1
        },
        mainTemplateId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Template",
            default: null
        },
        abTemplateId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Template",
            default: null
        },
        followUpTemplates: {
            type: [followUpStepSchema],
            default: []
        },
        accountIds: {
            type: [{ type: mongoose.Schema.Types.ObjectId, ref: "EmailAccount" }],
            default: []
        },
        leadIds: {
            type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Lead" }],
            default: []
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
            timezone: {
                type: String,
                default: "UTC"
            },
            startDate: { type: Date, default: null },
            endDate: { type: Date, default: null },
            startTime: { type: String, default: "09:00" },
            endTime: { type: String, default: "17:00" },
            sendDelaySeconds: { type: Number, default: 30, min: 5 }
        },
        stats: {
            totalLeads: { type: Number, default: 0 },
            sentCount: { type: Number, default: 0 },
            deliveredCount: { type: Number, default: 0 },
            bouncedCount: { type: Number, default: 0 },
            failedCount: { type: Number, default: 0 },
            repliedCount: { type: Number, default: 0 }
        }
    },
    {
        timestamps: true
    }
);

campaignSchema.index({ userId: 1, status: 1, createdAt: -1 });

const Campaign = mongoose.model("Campaign", campaignSchema);
export default Campaign;
