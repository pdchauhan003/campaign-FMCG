import Template from "../models/mongodb/Template.js";
import { ApiError, sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/**
 * GET /api/templates
 */
export const listTemplates = asyncHandler(async (req, res) => {
    const templates = await Template.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .lean();

    return sendSuccess(res, 200, "Templates fetched", { templates });
});

/**
 * POST /api/templates
 */
export const createTemplate = asyncHandler(async (req, res) => {
    const template = await Template.create({
        ...req.body,
        userId: req.user._id
    });

    return sendSuccess(res, 201, "Template created", { template });
});

/**
 * DELETE /api/templates/:id
 */
export const deleteTemplate = asyncHandler(async (req, res) => {
    const deleted = await Template.findOneAndDelete({
        _id: req.params.id,
        userId: req.user._id
    });
    if (!deleted) {
        throw new ApiError(404, "Template not found");
    }

    return sendSuccess(res, 200, "Template deleted");
});
