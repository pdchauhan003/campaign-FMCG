import express from "express";
import { z } from "zod";
import {
    listCampaigns,
    getCampaignById,
    createCampaign,
    updateCampaign,
    launchCampaign,
    updateCampaignStatus,
    deleteCampaign,
    copyCampaign,
    addMoreLeads
} from "../controllers/campaignController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validate, validateQuery, validateParams } from "../middleware/validationMiddleware.js";

const router = express.Router();

const categoryEnum = z.enum([
    "cold-outreach",
    "follow-up",
    "newsletter",
    "promotional",
    "transactional",
    "welcome-series",
    "general",
    "other"
]);

const objectIdString = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID");

const createCampaignSchema = z.object({
    name: z.string().trim().min(2, "Campaign name is required").max(100),
    description: z.string().trim().max(500).optional(),
    category: categoryEnum.optional(),
    campaignType: z.enum(["single", "with_follow_ups"]).optional(),
    tags: z.array(z.string().trim().max(30)).max(5).optional()
});

const updateCampaignSchema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().max(500).optional(),
    category: categoryEnum.optional(),
    campaignType: z.enum(["single", "with_follow_ups"]).optional(),
    tags: z.array(z.string().trim().max(30)).max(5).optional(),
    currentStep: z.number().int().min(1).max(7).optional(),
    stopOnReply: z.boolean().optional(),
    initialEmail: z
        .object({
            name: z.string().trim().max(100).optional(),
            subject: z.string().trim().max(200),
            bodyHtml: z.string(),
            category: z.string().trim().optional()
        })
        .optional(),
    followUpTemplates: z
        .array(
            z.object({
                templateId: objectIdString.nullable().optional(),
                name: z.string().trim().max(100).optional(),
                subject: z.string().trim().max(200),
                bodyHtml: z.string(),
                delayDays: z.number().int().min(0).max(60).optional(),
                sameThread: z.boolean().optional()
            })
        )
        .max(7)
        .optional(),
    leadIds: z.array(objectIdString).optional(),
    accountIds: z.array(objectIdString).optional(),
    distributionMode: z.enum(["round_robin", "manual"]).optional(),
    manualDistribution: z
        .array(
            z.object({
                accountId: objectIdString,
                leadCount: z.number().int().min(0)
            })
        )
        .optional(),
    schedule: z
        .object({
            mode: z.enum(["instant", "scheduled"]).optional(),
            speedProfile: z.enum(["safe", "standard", "aggressive"]).optional(),
            timezone: z.string().trim().optional(),
            startDate: z.string().nullable().optional(),
            endDate: z.string().nullable().optional(),
            startTime: z.string().optional(),
            endTime: z.string().optional(),
            sendDays: z.array(z.string()).optional(),
            sendDelaySeconds: z.number().int().min(5).optional(),
            sendGapMinMs: z.number().int().min(5000).optional(),
            sendGapMaxMs: z.number().int().min(5000).optional(),
            maxDailyEmails: z.number().int().min(1).max(500).optional()
        })
        .optional()
});

const statusSchema = z.object({
    status: z.enum(["draft", "running", "paused", "stopped"])
});

const addMoreLeadsSchema = z.object({
    leadIds: z.array(objectIdString).min(1, "Select at least 1 lead"),
    manualDistribution: z
        .array(
            z.object({
                accountId: objectIdString,
                leadCount: z.number().int().min(0)
            })
        )
        .optional()
});

const listQuerySchema = z.object({
    search: z.string().trim().max(100).optional(),
    draftOnly: z.enum(["true", "false"]).optional(),
    status: z
        .enum(["all", "draft", "scheduled", "running", "paused", "stopped", "completed", "failed"])
        .optional(),
    category: z.enum(["all", ...categoryEnum.options]).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce
        .number()
        .int()
        .refine((val) => [6, 12, 24, 48].includes(val), "Invalid limit")
        .optional()
});

const idParamSchema = z.object({ id: objectIdString });

router.use(authenticate);

router.get("/", validateQuery(listQuerySchema), listCampaigns);
router.get("/:id", validateParams(idParamSchema), getCampaignById);
router.post("/", validate(createCampaignSchema), createCampaign);
router.patch("/:id", validateParams(idParamSchema), validate(updateCampaignSchema), updateCampaign);
router.post("/:id/launch", validateParams(idParamSchema), launchCampaign);
router.post("/:id/copy", validateParams(idParamSchema), copyCampaign);
router.post("/:id/leads", validateParams(idParamSchema), validate(addMoreLeadsSchema), addMoreLeads);
router.patch("/:id/status", validateParams(idParamSchema), validate(statusSchema), updateCampaignStatus);
router.delete("/:id", validateParams(idParamSchema), deleteCampaign);

export default router;
