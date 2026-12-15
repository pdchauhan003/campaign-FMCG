import mongoose from "mongoose";

const templateSchema = new mongoose.Schema(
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
        subject: {
            type: String,
            required: true,
            trim: true
        },
        bodyHtml: {
            type: String,
            required: true
        },
        bodyText: {
            type: String,
            default: ""
        },
        isFollowUp: {
            type: Boolean,
            default: false,
            index: true
        },
        mergeTags: {
            type: [String],
            default: []
        },
        isDraft: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

const Template = mongoose.model("Template", templateSchema);
export default Template;
