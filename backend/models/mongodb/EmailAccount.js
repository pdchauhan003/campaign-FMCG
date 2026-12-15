import mongoose from "mongoose";

const emailAccountSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },
        displayName: {
            type: String,
            trim: true,
            default: ""
        },
        provider: {
            type: String,
            enum: ["gmail", "microsoft", "yahoo", "custom"],
            required: true
        },
        authMethod: {
            type: String,
            enum: ["app_password", "oauth2"],
            default: "app_password"
        },
        // Stored encrypted via AES-256-GCM (never plain text)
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
            default: 50,
            min: 1
        },
        sentToday: {
            type: Number,
            default: 0,
            min: 0
        },
        warmupStats: {
            sentCount: { type: Number, default: 0 },
            receivedCount: { type: Number, default: 0 },
            repliedCount: { type: Number, default: 0 },
            spamRescuedCount: { type: Number, default: 0 },
            bouncedCount: { type: Number, default: 0 }
        },
        status: {
            type: String,
            enum: ["active", "paused", "disconnected"],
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

emailAccountSchema.index({ userId: 1, email: 1 }, { unique: true });

const EmailAccount = mongoose.model("EmailAccount", emailAccountSchema);
export default EmailAccount;
