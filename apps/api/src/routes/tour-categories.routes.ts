import { Router } from "express";
import { create, list, remove, rename } from "../controllers/tour-categories.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const moduleGuard = requireModule("tours", { alsoReadableBy: ["bookings", "campaigns", "website", "reports"] });

const router = Router();

router.get("/", requireAuth, moduleGuard, asyncHandler(list));
router.post("/", requireAuth, moduleGuard, asyncHandler(create));
router.patch("/:id", requireAuth, moduleGuard, asyncHandler(rename));
router.delete("/:id", requireAuth, moduleGuard, asyncHandler(remove));

export default router;
