import express from "express";

import {
  register,
  login,
  logout,
  getCurrentUser,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";

import validate from "../middleware/validateMiddleware.js";

import {
  loginLimiter,
  forgotPasswordLimiter,
  forgotPasswordEmailLimiter,
  resetPasswordLimiter,
} from "../middleware/rateLimitMiddleware.js";

import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/authValidator.js";

const router = express.Router();

// Register user
router.post("/register", validate(registerSchema), register);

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

export default router;
