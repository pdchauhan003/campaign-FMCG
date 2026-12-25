import WarmupPool from "../models/mongodb/WarmupPool.js";
import { verifySmtpCredentials } from "../utils/smtpHelper.js";
import { ensureAccountUnique } from "../utils/accountUniqueness.js";
import {
    buildAccountFilter,
    paginateAccounts,
    verifyAndCreateAccount,
    verifyAndBulkImport,
    fetchAccountWarmupLogs
} from "../utils/accountServiceHelper.js";
import { ApiError, sendSuccess } from "../utils/apiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js";

/**
 * POST /api/warmuppool/verify
 */
export const verifyPoolAccount = asyncHandler(async (req, res) => {
    const { name, email, appPassword, category } = req.body;

    await ensureAccountUnique({ name, email });

    try {
        const verified = await verifySmtpCredentials({ email, appPassword, category });
        return sendSuccess(res, 200, "Account verified successfully", verified);
    } catch (error) {
        throw new ApiError(400, `Verification failed: ${error.message}`);
    }
});

/**
 * GET /api/warmuppool
 */
export const listPoolAccounts = asyncHandler(async (req, res) => {
    const { search = "", category = "all", page = 1, limit = 10 } = req.validatedQuery || {};
    const filter = buildAccountFilter({ search, category });

    const data = await paginateAccounts({
        Model: WarmupPool,
        filter,
        page,
        limit,
        populateField: "addedBy"
    });

    return sendSuccess(res, 200, "Warm-up pool accounts fetched", data);
});

/**
 * POST /api/warmuppool
 */
export const addPoolAccount = asyncHandler(async (req, res) => {
    const { name, email, appPassword, category } = req.body;

    const account = await verifyAndCreateAccount({
        Model: WarmupPool,
        name,
        email,
        appPassword,
        category,
        ownerField: "addedBy",
        ownerId: req.user._id
    });

    return sendSuccess(res, 201, "Warm-up pool account verified and added", { account });
});

/**
 * POST /api/warmuppool/bulk-import
 */
export const bulkImportPoolAccounts = asyncHandler(async (req, res) => {
    const result = await verifyAndBulkImport({
        Model: WarmupPool,
        accounts: req.body.accounts,
        ownerField: "addedBy",
        ownerId: req.user._id
    });

    return sendSuccess(
        res,
        201,
        `Verified and imported ${result.insertedCount} account(s). Skipped ${result.skippedCount}.`,
        result
    );
});

/**
 * PATCH /api/warmuppool/:id/toggle
 */
export const togglePoolAccount = asyncHandler(async (req, res) => {
    const account = await WarmupPool.findById(req.params.id);
    if (!account) {
        throw new ApiError(404, "Warm-up pool account not found");
    }

    account.isActive = !account.isActive;
    account.activity = account.isActive ? "active" : "pause";
    await account.save();

    return sendSuccess(res, 200, "Account status updated", { account });
});

/**
 * PATCH /api/warmuppool/:id/activity
 */
export const updatePoolActivity = asyncHandler(async (req, res) => {
    const account = await WarmupPool.findById(req.params.id);
    if (!account) {
        throw new ApiError(404, "Warm-up pool account not found");
    }

    account.activity = req.body.activity;
    account.isActive = req.body.activity === "active";
    await account.save();

    return sendSuccess(res, 200, "Account activity updated", { account });
});

/**
 * DELETE /api/warmuppool/:id
 */
export const deletePoolAccount = asyncHandler(async (req, res) => {
    const deleted = await WarmupPool.findByIdAndDelete(req.params.id);
    if (!deleted) {
        throw new ApiError(404, "Warm-up pool account not found");
    }

    return sendSuccess(res, 200, "Warm-up pool account deleted");
});

/**
 * GET /api/warmuppool/:id/logs
 */
export const getPoolAccountLogs = asyncHandler(async (req, res) => {
    const account = await WarmupPool.findById(req.params.id).lean();
    if (!account) {
        throw new ApiError(404, "Warm-up pool account not found");
    }

    const { cursor, limit, filter } = req.validatedQuery || {};
    const result = await fetchAccountWarmupLogs({
        accountEmail: account.email,
        cursor,
        limit,
        filter
    });
    return sendSuccess(res, 200, "Warm-up pool logs fetched", result);
});
