import { Router } from "express";
import rateLimit from "express-rate-limit";
import { search } from "../controllers/domains.controller";
import { requireAuth } from "../middleware/auth";
import { requireOwner } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";
import { sendError } from "../utils/api-response";
import { env } from "../config/env";

const router = Router();

// Each search fans out to an outside service, so it gets its own, tighter limit.
const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: env.nodeEnv === "test" ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    sendError(res, "Çok fazla alan adı sorgusu yapıldı. Lütfen bir dakika sonra tekrar deneyin.", 429);
  },
});

// Domains are an account-level matter — the main manager only.
router.use(requireAuth, requireOwner);
router.get("/search", searchLimiter, asyncHandler(search));

export default router;
