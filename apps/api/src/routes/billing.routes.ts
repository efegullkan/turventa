import { Router } from "express";
import { applyOffer, changePlan, deleteAccount, overview } from "../controllers/billing.controller";
import { requireAuth } from "../middleware/auth";
import { offerCodeRateLimiter } from "../middleware/rate-limit";
import { requireOwner } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const router = Router();

// Plan, payment status and closing the account are never delegable.
router.use(requireAuth, requireOwner);

router.get("/", asyncHandler(overview));
router.post("/change-plan", asyncHandler(changePlan));
router.post("/apply-offer", offerCodeRateLimiter, asyncHandler(applyOffer));
router.delete("/account", asyncHandler(deleteAccount));

export default router;
