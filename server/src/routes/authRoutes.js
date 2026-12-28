import express from "express";
import {
  register,
  verifyEmail,
  login,
  logout,
  getCurrentUser,
  forgotPassword,
  resetPassword,
  resendVerificationEmail,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import validate from "../middleware/validateMiddleware.js";
import {
  loginLimiter,
  verifyEmailLimiter,
  forgotPasswordLimiter,
  forgotPasswordEmailLimiter,
  resetPasswordLimiter,
  resendVerificationLimiter,
  resendVerificationEmailLimiter,
} from "../middleware/rateLimitMiddleware.js";
import {
  registerSchema,
  verifyEmailSchema,
  loginSchema,
  forgotPasswordSchema,
  resendVerificationSchema,
  resetPasswordSchema,
} from "../validators/authValidator.js";

const router = express.Router();

// Register user
router.post("/register", validate(registerSchema), register);
router.post(
  "/verify-email",
  verifyEmailLimiter,
  validate(verifyEmailSchema),
  verifyEmail,
);

// Login user
router.post("/login", loginLimiter, validate(loginSchema), login);

// Logout user
router.post("/logout", logout);

// Get current authenticated user
router.get("/me", protect, getCurrentUser);

// Forgot password
router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  validate(forgotPasswordSchema),
  forgotPasswordEmailLimiter,
  forgotPassword,
);

// Reset password
router.post(
  "/reset-password",
  resetPasswordLimiter,
  validate(resetPasswordSchema),
  resetPassword,
);

// Resend verification email
router.post(
  "/resend-verification",
  resendVerificationLimiter,
  validate(resendVerificationSchema),
  resendVerificationEmailLimiter,
  resendVerificationEmail,
);

export default router;
