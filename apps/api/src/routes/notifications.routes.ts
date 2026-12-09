import { Router } from "express";
import { list, markAllRead, markRead } from "../controllers/notifications.controller";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/async-handler";

const router = Router();

router.get("/", requireAuth, asyncHandler(list));
router.post("/read-all", requireAuth, asyncHandler(markAllRead));
router.patch("/:id/read", requireAuth, asyncHandler(markRead));

export default router;
