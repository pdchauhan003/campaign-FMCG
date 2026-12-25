import mongoose from "mongoose";

const warmupPoolSchema = new mongoose.Schema(
    {
        addedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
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
        // Saved in locked (encrypted) form, never as plain text
        appPasswordEncrypted: {
            type: String,
            required: true,
            select: false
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
        isVerified: {
            type: Boolean,
            default: false
        },
        healthScore: {
            type: Number,
            min: 0,
            max: 100,
            default: 0,
            index: true
        },
        isActive: {
            type: Boolean,
            default: true,
            index: true
        },
        activity: {
            type: String,
            enum: ["active", "pause", "completed"],
            default: "active",
            index: true
        },
        dailyLimit: {
            type: Number,
            default: 30
        },
        sentToday: {
            type: Number,
            default: 0
        },
        receivedToday: {
            type: Number,
            default: 0
        },
        dailyLimits: {
            sending: { type: Number, default: 20, min: 1 },
            receiving: { type: Number, default: 30, min: 1 }
        },
        usage: {
            sentToday: { type: Number, default: 0, min: 0 },
            receivedToday: { type: Number, default: 0, min: 0 }
        }
    },
    {
        timestamps: true
    }
);

warmupPoolSchema.index({ category: 1, isActive: 1, createdAt: -1 });
warmupPoolSchema.index({ addedBy: 1, createdAt: -1 });

warmupPoolSchema.pre("save", function () {
    if (this.healthScore >= 100) {
        this.activity = "completed";
    }
});

const WarmupPool = mongoose.model("WarmupPool", warmupPoolSchema);
export default WarmupPool;
