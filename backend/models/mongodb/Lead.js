import mongoose from "mongoose";

const leadSchema = new mongoose.Schema(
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
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },
        category: {
            type: String,
            trim: true,
            default: "general",
            index: true
        },
        tags: {
            type: [String],
            default: [],
            index: true
        },
        status: {
            type: String,
            enum: ["active", "unsubscribed", "bounced"],
            default: "active",
            index: true
        },
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        }
    },
    {
        timestamps: true
    }
);

leadSchema.index({ userId: 1, email: 1 }, { unique: true });

const Lead = mongoose.model("Lead", leadSchema);
export default Lead;
