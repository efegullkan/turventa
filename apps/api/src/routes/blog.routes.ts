import { Router } from "express";
import * as blog from "../controllers/blog.controller";
import { requireAuth } from "../middleware/auth";
import { requireModule } from "../middleware/permissions";
import { requirePlanFeature } from "../middleware/features";
import { asyncHandler } from "../utils/async-handler";

const moduleGuard = requireModule("blog");

const router = Router();

router.use(requireAuth, moduleGuard);
// Posts already online stay readable after a downgrade; writing needs the feature.
router.use(
  requirePlanFeature("blog", "Blog yönetimi mevcut paketinizde yer almıyor. Yazı yazmak ve yayınlamak için paketinizi yükseltin.", {
    writesOnly: true,
  })
);

router.get("/posts", asyncHandler(blog.listPosts));
router.post("/posts", asyncHandler(blog.createPost));
router.get("/posts/:id", asyncHandler(blog.getPost));
router.patch("/posts/:id", asyncHandler(blog.updatePost));
router.delete("/posts/:id", asyncHandler(blog.deletePost));
router.post("/posts/:id/publish", asyncHandler(blog.publishPost));
router.post("/posts/:id/schedule", asyncHandler(blog.schedulePost));
router.post("/posts/:id/unpublish", asyncHandler(blog.unpublishPost));
router.post("/posts/:id/archive", asyncHandler(blog.archivePost));
router.post("/posts/:id/restore", asyncHandler(blog.restorePost));

router.get("/categories", asyncHandler(blog.listCategories));
router.post("/categories", asyncHandler(blog.createCategory));
router.patch("/categories/:id", asyncHandler(blog.updateCategory));
router.delete("/categories/:id", asyncHandler(blog.deleteCategory));

router.get("/tags", asyncHandler(blog.listTags));
router.post("/tags", asyncHandler(blog.createTag));
router.patch("/tags/:id", asyncHandler(blog.updateTag));
router.delete("/tags/:id", asyncHandler(blog.deleteTag));

export default router;
