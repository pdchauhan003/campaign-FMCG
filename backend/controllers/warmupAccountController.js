import EmailAccount from "../models/mongodb/EmailAccount.js";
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
 * POST /api/warmupaccount/verify
 */
export const verifyWarmupAccount = asyncHandler(async (req, res) => {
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
 * GET /api/warmupaccount
 */
export const listWarmupAccounts = asyncHandler(async (req, res) => {
    const { search = "", category = "all", page = 1, limit = 10 } = req.validatedQuery || {};
    const filter = buildAccountFilter({
        search,
        category,
        baseFilter: { userId: req.user._id }
    });

    const data = await paginateAccounts({
        Model: EmailAccount,
        filter,
        page,
        limit,
        populateField: "userId"
    });

    return sendSuccess(res, 200, "Warm-up accounts fetched", data);
});

/**
 * POST /api/warmupaccount
 */
export const addWarmupAccount = asyncHandler(async (req, res) => {
    const { name, email, appPassword, category } = req.body;

    const account = await verifyAndCreateAccount({
        Model: EmailAccount,
        name,
        email,
        appPassword,
        category,
        ownerField: "userId",
        ownerId: req.user._id,
        extraFields: { authMethod: "app_password", isWarmupEnabled: true }
    });

    return sendSuccess(res, 201, "Warm-up account verified and added", { account });
});

/**
 * POST /api/warmupaccount/bulk-import
 */
export const bulkImportWarmupAccounts = asyncHandler(async (req, res) => {
    const result = await verifyAndBulkImport({
        Model: EmailAccount,
        accounts: req.body.accounts,
        ownerField: "userId",
        ownerId: req.user._id,
        extraFields: { authMethod: "app_password", isWarmupEnabled: true }
    });

    return sendSuccess(
        res,
        201,
        `Verified and imported ${result.insertedCount} account(s). Skipped ${result.skippedCount}.`,
        result
    );
});

/**
 * PATCH /api/warmupaccount/:id/toggle
 */
export const toggleWarmupAccount = asyncHandler(async (req, res) => {
    const account = await EmailAccount.findOne({
        _id: req.params.id,
        userId: req.user._id
    });
    if (!account) {
        throw new ApiError(404, "Warm-up account not found");
    }

    account.status = account.status === "active" ? "paused" : "active";
    account.isWarmupEnabled = account.status === "active";
    account.activity = account.status === "active" ? "active" : "pause";
    await account.save();

    return sendSuccess(res, 200, "Account status updated", { account });
});

/**
 * PATCH /api/warmupaccount/:id/activity
 */
export const updateWarmupActivity = asyncHandler(async (req, res) => {
    const account = await EmailAccount.findOne({
        _id: req.params.id,
        userId: req.user._id
    });
    if (!account) {
        throw new ApiError(404, "Warm-up account not found");
    }

    account.activity = req.body.activity;
    account.status = req.body.activity === "active" ? "active" : "paused";
    account.isWarmupEnabled = req.body.activity === "active";
    await account.save();

    return sendSuccess(res, 200, "Account activity updated", { account });
});

/**
 * DELETE /api/warmupaccount/:id
 */
export const deleteWarmupAccount = asyncHandler(async (req, res) => {
    const deleted = await EmailAccount.findOneAndDelete({
        _id: req.params.id,
        userId: req.user._id
    });
    if (!deleted) {
        throw new ApiError(404, "Warm-up account not found");
    }

    return sendSuccess(res, 200, "Warm-up account deleted");
});

/**
 * GET /api/warmupaccount/:id/logs
 */
export const getWarmupAccountLogs = asyncHandler(async (req, res) => {
    const account = await EmailAccount.findOne({
        _id: req.params.id,
        userId: req.user._id
    }).lean();
    if (!account) {
        throw new ApiError(404, "Warm-up account not found");
    }

    const { cursor, limit, filter } = req.validatedQuery || {};
    const result = await fetchAccountWarmupLogs({
        accountId: account._id,
        accountEmail: account.email,
        cursor,
        limit,
        filter
    });
    return sendSuccess(res, 200, "Warm-up account logs fetched", result);
});
