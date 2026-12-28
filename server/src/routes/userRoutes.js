import express from "express";

import {
  getMyProfile,
  updateMyProfile,
  updateMyAvatar,
  deleteMyAvatar,
  changeMyPassword,
} from "../controllers/userController.js";

import { protect } from "../middleware/authMiddleware.js";

import { uploadAvatar } from "../middleware/uploadMiddleware.js";

import {
  avatarLimiter,
  changePasswordLimiter,
} from "../middleware/rateLimitMiddleware.js";

import validate from "../middleware/validateMiddleware.js";

import {
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/userValidator.js";

const router = express.Router();

// ========================================
// USER PROFILE ROUTES
// ========================================

// Get profile
router.get("/me", protect, getMyProfile);

// Update profile
router.patch("/me", protect, validate(updateProfileSchema), updateMyProfile);

// ========================================
// AVATAR MANAGEMENT ROUTES
// ========================================

// Upload or replace avatar
router.put("/me/avatar", protect, avatarLimiter, uploadAvatar, updateMyAvatar);

// Delete avatar
router.delete("/me/avatar", protect, avatarLimiter, deleteMyAvatar);

// ========================================
// PASSWORD MANAGEMENT ROUTES
// ========================================

// Change password
router.patch(
  "/me/password",
  protect,
  changePasswordLimiter,
  validate(changePasswordSchema),
  changeMyPassword,
);

export default router;
