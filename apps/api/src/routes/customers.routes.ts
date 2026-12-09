import { Router } from "express";
import { checkDuplicate, create, getOne, list, segments, update } from "../controllers/customers.controller";
import {
  create as createActivity,
  list as listActivities,
  remove as removeActivity,
  update as updateActivity,
} from "../controllers/customer-activities.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const moduleGuard = requireModule("customers", { alsoReadableBy: ["bookings"] });

const router = Router();

router.get("/", requireAuth, moduleGuard, asyncHandler(list));
router.get("/segments", requireAuth, moduleGuard, asyncHandler(segments));
router.get("/check-duplicate", requireAuth, moduleGuard, asyncHandler(checkDuplicate));
router.post("/", requireAuth, moduleGuard, asyncHandler(create));
router.get("/:id", requireAuth, moduleGuard, asyncHandler(getOne));
router.patch("/:id", requireAuth, moduleGuard, asyncHandler(update));

router.get("/:customerId/activities", requireAuth, moduleGuard, asyncHandler(listActivities));
router.post("/:customerId/activities", requireAuth, moduleGuard, asyncHandler(createActivity));
router.patch("/:customerId/activities/:id", requireAuth, moduleGuard, asyncHandler(updateActivity));
router.delete("/:customerId/activities/:id", requireAuth, moduleGuard, asyncHandler(removeActivity));

export default router;
