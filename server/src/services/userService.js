import User from "../models/User.js";
import bcrypt from "bcryptjs";
import { disconnectInvalidatedSessions } from "./socketService.js";
import { sendEmail } from "./emailService.js";

import { passwordChangedEmail } from "../templates/passwordChangedEmail.js";
import ApiError from "../utils/ApiError.js";

// ========================================
// FORMAT USER PROFILE
// ========================================

export const formatUserProfile = (user) => {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || "",
    emailVerificationStatus: user.emailVerificationStatus ?? "legacy",
    emailVerifiedAt: user.emailVerifiedAt ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

// ========================================
// GET USER PROFILE
// ========================================

export const getUserProfile = (user) => {
  return formatUserProfile(user);
};

// ========================================
// UPDATE USER PROFILE
// ========================================

export const updateUserProfile = async (userId, { name }) => {
  const user = await User.findOneAndUpdate(
    {
      _id: userId,
      isActive: true,
    },
    {
      $set: {
        name,
      },
    },
    {
      returnDocument: "after",
      runValidators: true,
    },
  );

  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  return formatUserProfile(user);
};

// ========================================
// CHANGE USER PASSWORD
// ========================================

export const changeUserPassword = async (
  authenticatedUser,
  { currentPassword, newPassword },
) => {
  const userId = authenticatedUser._id;

  const sessionVersion = authenticatedUser.sessionVersion ?? 0;

  // Fetch current password
  const user = await User.findOne({
    _id: userId,
    isActive: true,
  }).select("+password +sessionVersion");

  if (!user) {
    throw new ApiError(404, "User account not found.");
  }

  // Check session consistency
  if ((user.sessionVersion ?? 0) !== sessionVersion) {
    throw new ApiError(401, "Session expired. Please login again.");
  }

  // Verify current password
  const isPasswordCorrect = await user.comparePassword(currentPassword);

  if (!isPasswordCorrect) {
    throw new ApiError(400, "Current password is incorrect.");
  }

  // Prevent password reuse
  if (currentPassword === newPassword) {
    throw new ApiError(
      400,
      "New password must be different from your current password.",
    );
  }

  // Hash new password
  const hashedPassword = await bcrypt.hash(newPassword, 12);

  // Support legacy records without sessionVersion
  const versionFilter =
    sessionVersion === 0
      ? {
          $or: [{ sessionVersion: 0 }, { sessionVersion: { $exists: false } }],
        }
      : { sessionVersion };

  // Atomically update password
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: userId,
      isActive: true,
      password: user.password,
      ...versionFilter,
    },

    {
      $set: {
        password: hashedPassword,
        passwordChangedAt: new Date(),
      },

      $unset: {
        passwordResetTokenHash: 1,
        passwordResetExpiresAt: 1,
      },

      $inc: {
        sessionVersion: 1,
      },
    },

    {
      returnDocument: "after",
      runValidators: true,

      projection: {
        _id: 1,
        email: 1,
        sessionVersion: 1,
      },
    },
  );

  // Prevent concurrent password changes
  if (!updatedUser) {
    throw new ApiError(
      409,
      "Account details have changed. Please login again.",
    );
  }

  // Disconnect previous socket sessions
  await disconnectInvalidatedSessions(
    updatedUser._id,
    updatedUser.sessionVersion,
  );

  // Send password change security notification
  void Promise.resolve()
    .then(() =>
      sendEmail({
        to: updatedUser.email,
        ...passwordChangedEmail(),
      }),
    )
    .catch(() => {
      console.error("Password change notification failed");
    });
};
