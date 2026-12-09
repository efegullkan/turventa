import { Router } from "express";
import * as website from "../controllers/website.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { asyncHandler } from "../utils/async-handler";

const moduleGuard = requireModule("website", { alsoReadableBy: ["blog"] });

const router = Router();

router.use(requireAuth, moduleGuard);

router.get("/overview", asyncHandler(website.getOverview));
router.patch("/theme", asyncHandler(website.updateTheme));
router.post("/theme/design-direction", asyncHandler(website.setDesignDirection));
router.post("/publish", asyncHandler(website.publish));
router.get("/preview", asyncHandler(website.getPreview));

router.get("/sections", asyncHandler(website.listSections));
router.post("/sections", asyncHandler(website.addSection));
router.patch("/sections/:id", asyncHandler(website.updateSection));
router.patch("/sections/:id/visibility", asyncHandler(website.setSectionVisibility));
router.delete("/sections/:id", asyncHandler(website.deleteSection));
router.post("/sections/:id/duplicate", asyncHandler(website.duplicateSection));
router.post("/sections/reorder", asyncHandler(website.reorderSections));

router.get("/nav-items", asyncHandler(website.listNavItems));
router.post("/nav-items", asyncHandler(website.addNavItem));
router.patch("/nav-items/:id", asyncHandler(website.updateNavItem));
router.patch("/nav-items/:id/visibility", asyncHandler(website.setNavItemVisibility));
router.delete("/nav-items/:id", asyncHandler(website.deleteNavItem));
router.post("/nav-items/reorder", asyncHandler(website.reorderNavItems));

router.get("/pages", asyncHandler(website.listPageMeta));
router.patch("/pages/:pageType", asyncHandler(website.updatePageMeta));

router.get("/assets", asyncHandler(website.listAssets));
router.patch("/assets/:id", asyncHandler(website.updateAsset));
router.delete("/assets/:id", asyncHandler(website.deleteAsset));

export default router;
