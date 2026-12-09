import { Router } from "express";
import {
  checkSlug,
  complete,
  completeTourStep,
  getStatus,
  saveBranding,
  saveBusinessInfo,
  saveSlug,
} from "../controllers/onboarding.controller";
import { requireAuth } from "../middleware/auth";
import { requireOwner } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const router = Router();

// Setting up the agency is the main manager's job, never delegated.
router.use(requireAuth, requireOwner);

router.get("/status", asyncHandler(getStatus));
router.patch("/business-info", asyncHandler(saveBusinessInfo));
router.patch("/branding", asyncHandler(saveBranding));
router.get("/slug-availability", asyncHandler(checkSlug));
router.patch("/slug", asyncHandler(saveSlug));
router.post("/complete-tour-step", asyncHandler(completeTourStep));
router.post("/complete", asyncHandler(complete));

export default router;
