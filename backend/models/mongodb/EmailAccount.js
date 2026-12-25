import mongoose from "mongoose";

const emailAccountSchema = new mongoose.Schema(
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
            unique: true,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        category: {
            type: String,
            enum: ["gmail", "microsoft", "yahoo", "custom"],
            default: "gmail",
            index: true
        },
        authMethod: {
            type: String,
            enum: ["app_password", "oauth2"],
            default: "app_password"
        },
        // Saved in locked (encrypted) form, never as plain text
        appPasswordEncrypted: {
            type: String,
            select: false,
            default: null
        },
        oauthTokensEncrypted: {
            type: String,
            select: false,
            default: null
        },
        smtpConfig: {
            host: { type: String, default: "" },
            port: { type: Number, default: 465 },
            secure: { type: Boolean, default: true }
        },
        imapConfig: {
            host: { type: String, default: "" },
            port: { type: Number, default: 993 },
            secure: { type: Boolean, default: true }
        },
        healthScore: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
            index: true
        },
        isWarmupEnabled: {
            type: Boolean,
            default: false,
            index: true
        },
        isCampaignReady: {
            type: Boolean,
            default: false,
            index: true
        },
        dailyLimit: {
            type: Number,
            default: 20,
            min: 1
        },
        sentToday: {
            type: Number,
            default: 0,
            min: 0
        },
        dailyLimits: {
            sending: { type: Number, default: 20, min: 1 },
            receiving: { type: Number, default: 30, min: 1 }
        },
        usage: {
            sentToday: { type: Number, default: 0, min: 0 },
            receivedToday: { type: Number, default: 0, min: 0 }
        },
        warmupStats: {
            sentCount: { type: Number, default: 0 },
            receivedCount: { type: Number, default: 0 },
            repliedCount: { type: Number, default: 0 },
            spamRescuedCount: { type: Number, default: 0 },
            bouncedCount: { type: Number, default: 0 }
        },
        dnsHealth: {
            mx: { type: Boolean, default: false },
            spf: { type: Boolean, default: false },
            dmarc: { type: Boolean, default: false },
            checkedAt: { type: Date, default: null }
        },
        isVerified: {
            type: Boolean,
            default: false
        },
        status: {
            type: String,
            enum: ["active", "paused", "disconnected"],
            default: "active",
            index: true
        },
        activity: {
            type: String,
            enum: ["active", "pause", "completed"],
            default: "active",
            index: true
        },
        lastCheckedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

emailAccountSchema.index({ userId: 1, category: 1, createdAt: -1 });
emailAccountSchema.index({ userId: 1, healthScore: -1, status: 1 });

emailAccountSchema.pre("save", function () {
    this.isCampaignReady = this.healthScore >= 70;
});

const EmailAccount = mongoose.model("EmailAccount", emailAccountSchema);
export default EmailAccount;
