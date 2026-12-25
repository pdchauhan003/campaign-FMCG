import express from "express";
import { z } from "zod";
import {
    verifyPoolAccount,
    listPoolAccounts,
    addPoolAccount,
    bulkImportPoolAccounts,
    togglePoolAccount,
    updatePoolActivity,
    deletePoolAccount,
    getPoolAccountLogs
} from "../controllers/warmupPoolController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validate, validateQuery, validateParams } from "../middleware/validationMiddleware.js";

const router = express.Router();

const categoryEnum = z.enum(["gmail", "microsoft", "yahoo", "custom"]);

const verifySchema = z.object({
    name: z.string().trim().min(1).max(80).optional(),
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    appPassword: z.string().min(4, "App password is required"),
    category: categoryEnum.optional()
});

const addSchema = z.object({
    name: z.string().trim().min(2, "Account name is required").max(80),
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    appPassword: z.string().min(4, "App password is required"),
    category: categoryEnum.optional(),
    isVerified: z.boolean().optional()
});

const bulkSchema = z.object({
    accounts: z
        .array(
            z.object({
                name: z.string().trim().min(1, "Name is required").max(80),
                email: z.string().trim().email("Valid email is required").toLowerCase(),
                appPassword: z.string().min(4, "App password is required"),
                category: categoryEnum.optional()
            })
        )
        .min(1, "At least one account is required")
        .max(500, "Maximum 500 accounts per import")
});

const listQuerySchema = z.object({
    search: z.string().trim().max(100).optional(),
    category: z.enum(["all", "gmail", "microsoft", "yahoo", "custom"]).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce
        .number()
        .int()
        .refine((val) => [5, 10, 50, 100].includes(val), "Limit must be 5, 10, 50, or 100")
        .optional()
});

const idParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid account ID")
});

const logsQuerySchema = z.object({
    cursor: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid cursor")
        .optional(),
    limit: z.coerce.number().int().min(5).max(50).optional().default(10),
    filter: z.enum(["all", "sent", "received", "failed"]).optional().default("all")
});

router.use(authenticate, authorizeRoles("admin"));

router.get("/", validateQuery(listQuerySchema), listPoolAccounts);
router.post("/verify", validate(verifySchema), verifyPoolAccount);
router.post("/", validate(addSchema), addPoolAccount);
router.post("/bulk-import", validate(bulkSchema), bulkImportPoolAccounts);
const activitySchema = z.object({
    activity: z.enum(["active", "pause"])
});

router.patch("/:id/toggle", validateParams(idParamSchema), togglePoolAccount);
router.patch("/:id/activity", validateParams(idParamSchema), validate(activitySchema), updatePoolActivity);
router.get(
    "/:id/logs",
    validateParams(idParamSchema),
    validateQuery(logsQuerySchema),
    getPoolAccountLogs
);
router.delete("/:id", validateParams(idParamSchema), deletePoolAccount);

export default router;
