import { Router } from "express";
import { addPayment, create, exportCsv, getOne, list, updateStatus } from "../controllers/bookings.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const moduleGuard = requireModule("bookings");

const router = Router();

router.get("/", requireAuth, moduleGuard, asyncHandler(list));
router.post("/", requireAuth, moduleGuard, asyncHandler(create));

// Static path — must be registered before the "/:id" dynamic route below.
router.get("/export", requireAuth, moduleGuard, asyncHandler(exportCsv));

router.get("/:id", requireAuth, moduleGuard, asyncHandler(getOne));
router.patch("/:id", requireAuth, moduleGuard, asyncHandler(updateStatus));
router.post("/:id/payments", requireAuth, moduleGuard, asyncHandler(addPayment));

export default router;
