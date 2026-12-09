import { Router } from "express";
import {
  create,
  createCode,
  getOne,
  list,
  performance,
  setStatus,
  toggleCode,
  update,
  updateCode,
} from "../controllers/campaigns.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const moduleGuard = requireModule("campaigns", { alsoReadableBy: ["reports"] });

const router = Router();

router.get("/", requireAuth, moduleGuard, asyncHandler(list));
router.post("/", requireAuth, moduleGuard, asyncHandler(create));
router.get("/:id", requireAuth, moduleGuard, asyncHandler(getOne));
router.patch("/:id", requireAuth, moduleGuard, asyncHandler(update));
router.post("/:id/status", requireAuth, moduleGuard, asyncHandler(setStatus));
router.get("/:id/performance", requireAuth, moduleGuard, asyncHandler(performance));

router.post("/:id/codes", requireAuth, moduleGuard, asyncHandler(createCode));
router.patch("/codes/:codeId", requireAuth, moduleGuard, asyncHandler(updateCode));
router.post("/codes/:codeId/toggle", requireAuth, moduleGuard, asyncHandler(toggleCode));

export default router;
