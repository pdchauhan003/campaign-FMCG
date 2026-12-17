import express from "express";
import { z } from "zod";
import { getDashboardStats } from "../controllers/dashboardController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validateQuery } from "../middleware/validationMiddleware.js";

const router = express.Router();

const statsQuerySchema = z.object({
    range: z.enum(["monthly", "daily"]).optional()
});

router.use(authenticate);
router.get("/stats", validateQuery(statsQuerySchema), getDashboardStats);

export default router;
