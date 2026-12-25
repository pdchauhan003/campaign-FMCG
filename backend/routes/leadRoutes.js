import express from "express";
import { z } from "zod";
import {
    listLeads,
    createLead,
    bulkImportLeads,
    updateLead,
    archiveLead
} from "../controllers/leadController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validate, validateQuery, validateParams } from "../middleware/validationMiddleware.js";

const router = express.Router();

const sourceEnum = z.enum([
    "website",
    "referral",
    "social_media",
    "email_campaign",
    "cold_call",
    "advertisement",
    "event",
    "other"
]);

const statusEnum = z.enum([
    "new",
    "contacted",
    "qualified",
    "proposal",
    "negotiation",
    "won",
    "lost",
    "unsubscribed",
    "bounced"
]);

const createLeadSchema = z.object({
    name: z.string().trim().min(1, "Full name is required").max(100),
    email: z.string().trim().email("Valid email is required").toLowerCase(),
    phone: z.string().trim().max(40).optional(),
    company: z.string().trim().max(120).optional(),
    country: z.string().trim().max(80).optional(),
    industry: z.string().trim().max(80).optional(),
    source: sourceEnum.optional(),
    status: statusEnum.optional(),
    tags: z.array(z.string().trim().max(30)).max(5, "Maximum 5 tags allowed").optional(),
    description: z.string().trim().max(500, "Maximum 500 characters").optional()
});

const updateLeadSchema = createLeadSchema.partial().extend({
    isValid: z.boolean().optional()
});

const bulkLeadsSchema = z.object({
    leads: z
        .array(
            z.object({
                name: z.string().trim().min(1).max(100),
                email: z.string().trim().email().toLowerCase(),
                phone: z.string().trim().max(40).optional(),
                company: z.string().trim().max(120).optional(),
                country: z.string().trim().max(80).optional(),
                industry: z.string().trim().max(80).optional(),
                source: sourceEnum.optional(),
                status: statusEnum.optional(),
                tags: z.array(z.string().trim().max(30)).max(5).optional(),
                description: z.string().trim().max(500).optional()
            })
        )
        .min(1, "At least one lead is required")
        .max(1000, "Maximum 1000 leads per import")
});

const listQuerySchema = z.object({
    search: z.string().trim().max(100).optional(),
    industry: z.string().trim().max(80).optional(),
    source: z.enum(["all", ...sourceEnum.options]).optional(),
    status: z.enum(["all", ...statusEnum.options]).optional(),
    dateRange: z.enum(["all", "today", "yesterday", "7d", "30d", "month"]).optional(),
    page: z.coerce.number().int().min(1).optional(),
    cursor: z
        .string()
        .regex(/^[0-9a-fA-F]{24}$/, "Invalid cursor")
        .optional(),
    mode: z.enum(["page", "cursor"]).optional(),
    limit: z.coerce
        .number()
        .int()
        .refine((val) => [5, 10, 20, 50, 100].includes(val), "Invalid limit")
        .optional()
});

const idParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid lead ID")
});

router.use(authenticate);

router.get("/", validateQuery(listQuerySchema), listLeads);
router.post("/", validate(createLeadSchema), createLead);
router.post("/bulk-import", validate(bulkLeadsSchema), bulkImportLeads);
router.patch("/:id", validateParams(idParamSchema), validate(updateLeadSchema), updateLead);
router.delete("/:id", validateParams(idParamSchema), archiveLead);

export default router;
