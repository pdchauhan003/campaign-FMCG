import mongoose from "mongoose";

const warmupPoolSchema = new mongoose.Schema(
    {
        addedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        provider: {
            type: String,
            enum: ["gmail", "microsoft", "yahoo", "custom"],
            required: true
        },
        // Stored encrypted via AES-256-GCM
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
        isActive: {
            type: Boolean,
            default: true,
            index: true
        },
        dailyLimit: {
            type: Number,
            default: 100
        },
        sentToday: {
            type: Number,
            default: 0
        },
        receivedToday: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

const WarmupPool = mongoose.model("WarmupPool", warmupPoolSchema);
export default WarmupPool;
