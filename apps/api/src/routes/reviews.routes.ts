import { Router } from "express";
import { list, moderate } from "../controllers/reviews.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const router = Router();

// Reviews belong to tours: viewing them needs tours.view, hiding/replying needs tours.manage.
router.use(requireAuth, requireModule("tours"));

router.get("/", asyncHandler(list));
router.patch("/:id", asyncHandler(moderate));

export default router;
