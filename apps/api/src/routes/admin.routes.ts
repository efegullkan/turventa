import { Router } from "express";
import * as adminAuthController from "../controllers/admin-auth.controller";
import * as adminOverviewController from "../controllers/admin-overview.controller";
import * as adminAgenciesController from "../controllers/admin-agencies.controller";
import * as adminPackagesController from "../controllers/admin-packages.controller";
import * as adminSubscriptionsController from "../controllers/admin-subscriptions.controller";
import * as adminDemosController from "../controllers/admin-demos.controller";
import * as adminOffersController from "../controllers/admin-offers.controller";
import * as adminAuditLogsController from "../controllers/admin-audit-logs.controller";
import * as adminBlog from "../controllers/admin-blog.controller";
import { requireSuperAdmin } from "../middleware/super-admin-auth";
import { adminLoginRateLimiter } from "../middleware/rate-limit";
import { asyncHandler } from "../utils/async-handler";

const router = Router();

// Not behind requireSuperAdmin — this is how a token is obtained in the
// first place. Rate-limited separately from (and more tightly than) the
// public booking endpoint, since this account is the platform's highest
// privilege.
router.post("/auth/login", adminLoginRateLimiter, asyncHandler(adminAuthController.login));

router.use(requireSuperAdmin);

router.get("/auth/me", asyncHandler(adminAuthController.me));

router.get("/overview", asyncHandler(adminOverviewController.overview));

router.get("/agencies", asyncHandler(adminAgenciesController.list));
router.get("/agencies/:id", asyncHandler(adminAgenciesController.getOne));
router.post("/agencies/:id/suspend", asyncHandler(adminAgenciesController.suspend));
router.post("/agencies/:id/activate", asyncHandler(adminAgenciesController.activate));
router.patch("/agencies/:id/storage-quota", asyncHandler(adminAgenciesController.setStorageQuota));
router.delete("/agencies/:id", asyncHandler(adminAgenciesController.remove));

router.get("/packages", asyncHandler(adminPackagesController.list));
router.post("/packages", asyncHandler(adminPackagesController.create));
router.patch("/packages/:id", asyncHandler(adminPackagesController.update));

router.get("/subscriptions", asyncHandler(adminSubscriptionsController.list));
router.patch("/subscriptions/:acentaId/plan", asyncHandler(adminSubscriptionsController.changePlan));
router.patch("/subscriptions/:acentaId/status", asyncHandler(adminSubscriptionsController.changeStatus));
router.patch("/subscriptions/:acentaId/period", asyncHandler(adminSubscriptionsController.extendPeriod));
router.patch("/subscriptions/:acentaId/trial", asyncHandler(adminSubscriptionsController.changeTrial));
router.patch("/subscriptions/:acentaId/end-date", asyncHandler(adminSubscriptionsController.setEndDate));
router.post("/subscriptions/:acentaId/renew", asyncHandler(adminSubscriptionsController.renew));
router.post("/subscriptions/:acentaId/extend-trial", asyncHandler(adminSubscriptionsController.extendTrial));

router.get("/demos", asyncHandler(adminDemosController.list));
router.post("/demos", asyncHandler(adminDemosController.create));
router.get("/demos/:id", asyncHandler(adminDemosController.getOne));
router.patch("/demos/:id", asyncHandler(adminDemosController.update));
router.delete("/demos/:id", asyncHandler(adminDemosController.remove));

router.get("/offers", asyncHandler(adminOffersController.list));
router.post("/offers", asyncHandler(adminOffersController.create));
router.patch("/offers/:id", asyncHandler(adminOffersController.update));
router.post("/agencies/:id/offer", asyncHandler(adminOffersController.setForAgency));
router.delete("/agencies/:id/offer", asyncHandler(adminOffersController.clearForAgency));

router.get("/audit-logs", asyncHandler(adminAuditLogsController.list));

// TURVENTA's own corporate blog — fixed to the platform owner context
// inside the controller, never derived from anything in the request.
router.get("/blog/posts", asyncHandler(adminBlog.listPosts));
router.post("/blog/posts", asyncHandler(adminBlog.createPost));
router.get("/blog/posts/:id", asyncHandler(adminBlog.getPost));
router.patch("/blog/posts/:id", asyncHandler(adminBlog.updatePost));
router.delete("/blog/posts/:id", asyncHandler(adminBlog.deletePost));
router.post("/blog/posts/:id/publish", asyncHandler(adminBlog.publishPost));
router.post("/blog/posts/:id/schedule", asyncHandler(adminBlog.schedulePost));
router.post("/blog/posts/:id/unpublish", asyncHandler(adminBlog.unpublishPost));
router.post("/blog/posts/:id/archive", asyncHandler(adminBlog.archivePost));
router.post("/blog/posts/:id/restore", asyncHandler(adminBlog.restorePost));

router.get("/blog/categories", asyncHandler(adminBlog.listCategories));
router.post("/blog/categories", asyncHandler(adminBlog.createCategory));
router.patch("/blog/categories/:id", asyncHandler(adminBlog.updateCategory));
router.delete("/blog/categories/:id", asyncHandler(adminBlog.deleteCategory));

router.get("/blog/tags", asyncHandler(adminBlog.listTags));
router.post("/blog/tags", asyncHandler(adminBlog.createTag));
router.patch("/blog/tags/:id", asyncHandler(adminBlog.updateTag));
router.delete("/blog/tags/:id", asyncHandler(adminBlog.deleteTag));

export default router;
