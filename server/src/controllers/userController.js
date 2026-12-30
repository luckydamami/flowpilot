import asyncHandler from "../utils/asyncHandler.js";

import {
  getUserProfile,
  updateUserProfile,
  changeUserPassword,
} from "../services/userService.js";
import { getCookieOptions } from "../utils/generateToken.js";

import { changeAvatar } from "../services/avatarService.js";

// ========================================
// GET MY PROFILE
// GET /api/users/me
// ========================================

export const getMyProfile = asyncHandler(async (req, res) => {
  const user = getUserProfile(req.user);

  res.status(200).json({
    success: true,
    message: "Profile fetched successfully.",
    data: {
      user,
    },
  });
});

// ========================================
// UPDATE MY PROFILE
// PATCH /api/users/me
// ========================================

export const updateMyProfile = asyncHandler(async (req, res) => {
  const user = await updateUserProfile(req.user._id, req.body);

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: {
      user,
    },
  });
});

// ========================================
// UPLOAD OR REPLACE AVATAR
// PUT /api/users/me/avatar
// ========================================

export const updateMyAvatar = asyncHandler(async (req, res) => {
  const user = await changeAvatar(req.user._id, req.file.buffer);

  res.status(200).json({
    success: true,
    message: "Profile picture updated successfully.",
    data: {
      user,
    },
  });
});

// ========================================
// DELETE AVATAR
// DELETE /api/users/me/avatar
// ========================================

export const deleteMyAvatar = asyncHandler(async (req, res) => {
  const user = await changeAvatar(req.user._id, null);

  res.status(200).json({
    success: true,
    message: "Profile picture removed successfully.",
    data: {
      user,
    },
  });
});
// ========================================
// CHANGE MY PASSWORD
// PATCH /api/users/me/password
// ========================================

export const changeMyPassword = asyncHandler(async (req, res) => {
  await changeUserPassword(req.user, req.body);

  // Clear current authentication cookie
  res.clearCookie("token", getCookieOptions());

  res.status(200).json({
    success: true,
    message: "Password changed successfully. Please login again.",
  });
});
