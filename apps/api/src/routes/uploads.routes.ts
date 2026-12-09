import { NextFunction, Request, Response, Router } from "express";
import { requireAuthOrSuperAdmin } from "../middleware/auth-or-super-admin";
import { requireAuth } from "../middleware/auth";
import { uploadRateLimiter } from "../middleware/rate-limit";
import { requireAnyPermission } from "../middleware/permissions";
import { imageUpload } from "../middleware/upload";
import { storageUsage, uploadImage } from "../controllers/uploads.controller";
import { AppError } from "../utils/app-error";
import { asyncHandler } from "../utils/async-handler";

const router = Router();

function handleUpload(req: Request, res: Response, next: NextFunction): void {
  imageUpload.single("file")(req, res, (err: unknown) => {
    if (err) {
      next(new AppError(err instanceof Error ? err.message : "Görsel yüklenemedi.", 422));
      return;
    }
    next();
  });
}

/** Platform super-admins pass straight through; agency users need at least
 * one permission that involves editing content with images. */
const requireUploadAccess = requireAnyPermission(
  "tours.manage",
  "website.manage",
  "blog.manage",
  "campaigns.manage",
  "settings.manage"
);
function allowUploads(req: Request, res: Response, next: NextFunction): void {
  if (req.superAdmin) {
    next();
    return;
  }
  requireUploadAccess(req, res, next);
}

router.post("/", uploadRateLimiter, requireAuthOrSuperAdmin, allowUploads, handleUpload, asyncHandler(uploadImage));
router.get("/usage", requireAuth, requireUploadAccess, asyncHandler(storageUsage));

export default router;
