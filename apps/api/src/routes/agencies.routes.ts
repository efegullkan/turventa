import { Router } from "express";
import { getPublicBySlug, getPublicSiteStatus, updateMe } from "../controllers/agencies.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const moduleGuard = requireModule("settings");

const router = Router();

router.get("/public/:slug", asyncHandler(getPublicBySlug));
router.get("/site-status/:slug", asyncHandler(getPublicSiteStatus));
router.patch("/me", requireAuth, moduleGuard, asyncHandler(updateMe));

export default router;
