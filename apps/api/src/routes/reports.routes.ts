import { Router } from "express";
import {
  campaignPerformanceReport,
  customers,
  exportCsv,
  funnel,
  sources,
  summary,
  timeseries,
  tourConversion,
  tours,
  utmSources,
} from "../controllers/reports.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const moduleGuard = requireModule("reports");

const router = Router();

router.get("/summary", requireAuth, moduleGuard, asyncHandler(summary));
router.get("/timeseries", requireAuth, moduleGuard, asyncHandler(timeseries));
router.get("/tours", requireAuth, moduleGuard, asyncHandler(tours));
router.get("/customers", requireAuth, moduleGuard, asyncHandler(customers));
router.get("/sources", requireAuth, moduleGuard, asyncHandler(sources));
router.get("/export", requireAuth, moduleGuard, asyncHandler(exportCsv));

router.get("/funnel", requireAuth, moduleGuard, asyncHandler(funnel));
router.get("/campaign-performance", requireAuth, moduleGuard, asyncHandler(campaignPerformanceReport));
router.get("/tour-conversion", requireAuth, moduleGuard, asyncHandler(tourConversion));
router.get("/utm-sources", requireAuth, moduleGuard, asyncHandler(utmSources));

export default router;
