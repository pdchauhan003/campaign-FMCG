import mongoose from "mongoose";

const sessionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        sessionId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        refreshTokenHash: {
            type: String,
            required: true
        },
        deviceInfo: {
            type: String,
            default: "unknown"
        },
        ipAddress: {
            type: String,
            default: null
        },
        isActive: {
            type: Boolean,
            default: true,
            index: true
        },
        expiresAt: {
            type: Date,
            required: true,
            index: { expires: 0 } // Automatically remove expired sessions from the database
        }
    },
    {
        timestamps: true
    }
);

sessionSchema.index({ userId: 1, isActive: 1 });

const Session = mongoose.model("Session", sessionSchema);
export default Session;
