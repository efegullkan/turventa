import { Router } from "express";
import {
  create,
  getOne,
  getPublicByAgencyAndSlug,
  list,
  listPublicByAgency,
  remove,
  resolveAgencyForSlug,
  update,
} from "../controllers/tours.controller";
import {
  cancel as cancelDeparture,
  create as createDeparture,
  list as listDepartures,
  listAgencyWide as listDeparturesAgencyWide,
  remove as removeDeparture,
  update as updateDeparture,
} from "../controllers/tour-departures.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { requirePlanFeature } from "../middleware/features";
import { asyncHandler } from "../utils/async-handler";

const moduleGuard = requireModule("tours", { alsoReadableBy: ["bookings", "campaigns", "website", "reports"] });

const router = Router();

// Agency storefront (public, tenant-scoped by agencySlug)
router.get("/by-agency/:agencySlug", asyncHandler(listPublicByAgency));
router.get("/public/:agencySlug/:tourSlug", asyncHandler(getPublicByAgencyAndSlug));

// Resolves a bare tour slug to its owning agency's slug — used only to
// redirect the legacy `/[tourSlug]` route to its canonical agency-scoped URL.
router.get("/resolve-agency/:slug", asyncHandler(resolveAgencyForSlug));

router.get("/", requireAuth, moduleGuard, asyncHandler(list));
router.post("/", requireAuth, moduleGuard, asyncHandler(create));
// Agency-wide departure feed (dashboard calendar) — a literal path, so it
// must be registered before the "/:id" dynamic route below or Express would
// match it as a tour id lookup instead.
router.get(
  "/departures",
  requireAuth,
  moduleGuard,
  requirePlanFeature("calendar", "Tur takvimi mevcut paketinizde yer almıyor. Kullanmak için paketinizi yükseltin."),
  asyncHandler(listDeparturesAgencyWide)
);
router.get("/:id", requireAuth, moduleGuard, asyncHandler(getOne));
router.patch("/:id", requireAuth, moduleGuard, asyncHandler(update));
router.delete("/:id", requireAuth, moduleGuard, asyncHandler(remove));

router.get("/:id/departures", requireAuth, moduleGuard, asyncHandler(listDepartures));
router.post("/:id/departures", requireAuth, moduleGuard, asyncHandler(createDeparture));
router.patch("/:id/departures/:departureId", requireAuth, moduleGuard, asyncHandler(updateDeparture));
router.post("/:id/departures/:departureId/cancel", requireAuth, moduleGuard, asyncHandler(cancelDeparture));
router.delete("/:id/departures/:departureId", requireAuth, moduleGuard, asyncHandler(removeDeparture));

export default router;
