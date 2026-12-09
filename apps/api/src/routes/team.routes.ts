import { Router } from "express";
import { create, overview, remove, resetPassword, update } from "../controllers/team.controller";
import { requireAuth } from "../middleware/auth";
import { requireOwner } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const router = Router();

// Team management is never delegable: only the agency's main manager.
router.use(requireAuth, requireOwner);

router.get("/", asyncHandler(overview));
router.post("/", asyncHandler(create));
router.patch("/:id", asyncHandler(update));
router.post("/:id/password", asyncHandler(resetPassword));
router.delete("/:id", asyncHandler(remove));

export default router;
