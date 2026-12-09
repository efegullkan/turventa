import { Router } from "express";
import {
  changePassword,
  forgotPassword,
  login,
  logout,
  me,
  register,
  resendVerification,
  resetPassword,
  updateMe,
  verifyEmail,
} from "../controllers/auth.controller";
import { emailVerifyRateLimiter, loginRateLimiter, passwordResetRateLimiter, registerRateLimiter } from "../middleware/rate-limit";
import { requireAuth } from "../middleware/auth";
import { asyncHandler } from "../utils/async-handler";

const router = Router();

router.post("/register", registerRateLimiter, asyncHandler(register));
router.post("/login", loginRateLimiter, asyncHandler(login));
router.post("/forgot-password", passwordResetRateLimiter, asyncHandler(forgotPassword));
router.post("/reset-password", passwordResetRateLimiter, asyncHandler(resetPassword));
router.post("/verify-email", emailVerifyRateLimiter, asyncHandler(verifyEmail));
router.post("/resend-verification", requireAuth, emailVerifyRateLimiter, asyncHandler(resendVerification));
router.post("/logout", logout);
router.get("/me", requireAuth, asyncHandler(me));
router.patch("/me", requireAuth, asyncHandler(updateMe));
router.post("/me/password", requireAuth, asyncHandler(changePassword));

export default router;
