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
        phone: {
            type: String,
            trim: true,
            default: ""
        },
        company: {
            type: String,
            trim: true,
            default: ""
        },
        country: {
            type: String,
            trim: true,
            default: ""
        },
        industry: {
            type: String,
            trim: true,
            default: "",
            index: true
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
            enum: [
                "new",
                "contacted",
                "qualified",
                "proposal",
                "negotiation",
                "won",
                "lost",
                "unsubscribed",
                "bounced"
            ],
            default: "new",
            index: true
        },
        source: {
            type: String,
            enum: [
                "website",
                "referral",
                "social_media",
                "email_campaign",
                "cold_call",
                "advertisement",
                "event",
                "other"
            ],
            default: "website",
            index: true
        },
        description: {
            type: String,
            trim: true,
            maxlength: 500,
            default: ""
        },
        isValid: {
            type: Boolean,
            default: true
        },
        isTrashed: {
            type: Boolean,
            default: false,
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
leadSchema.index({ userId: 1, isTrashed: 1, status: 1, createdAt: -1 });
leadSchema.index({ userId: 1, isTrashed: 1, source: 1, industry: 1 });

const Lead = mongoose.model("Lead", leadSchema);
export default Lead;
