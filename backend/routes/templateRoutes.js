import express from "express";
import { z } from "zod";
import {
    listTemplates,
    createTemplate,
    deleteTemplate
} from "../controllers/templateController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validate, validateParams } from "../middleware/validationMiddleware.js";

const router = express.Router();

const createTemplateSchema = z.object({
    name: z.string().trim().min(1, "Template name is required").max(100),
    subject: z.string().trim().min(1, "Subject is required").max(200),
    bodyHtml: z.string().min(1, "Email body is required"),
    bodyText: z.string().optional(),
    isFollowUp: z.boolean().optional(),
    isDraft: z.boolean().optional()
});

const idParamSchema = z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid template ID")
});

router.use(authenticate);

router.get("/", listTemplates);
router.post("/", validate(createTemplateSchema), createTemplate);
router.delete("/:id", validateParams(idParamSchema), deleteTemplate);

export default router;
