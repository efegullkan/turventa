import { Router } from "express";
import { cancel, complete, create, list, summary, update } from "../controllers/customer-tasks.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const moduleGuard = requireModule("customers");

const router = Router();

router.get("/", requireAuth, moduleGuard, asyncHandler(list));
router.get("/summary", requireAuth, moduleGuard, asyncHandler(summary));
router.post("/", requireAuth, moduleGuard, asyncHandler(create));
router.patch("/:id", requireAuth, moduleGuard, asyncHandler(update));
router.post("/:id/complete", requireAuth, moduleGuard, asyncHandler(complete));
router.post("/:id/cancel", requireAuth, moduleGuard, asyncHandler(cancel));

export default router;
