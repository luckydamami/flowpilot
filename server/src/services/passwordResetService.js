import User from "../models/User.js";

import {
  createPasswordResetToken,
  hashResetToken,
} from "../utils/passwordResetToken.js";
import { passwordChangedEmail } from "../templates/passwordChangedEmail.js";
import { disconnectInvalidatedSessions } from "./socketService.js";
import { resetPasswordEmail } from "../templates/resetPasswordEmail.js";
import bcrypt from "bcryptjs";
import ApiError from "../utils/ApiError.js";
import { sendEmail } from "./emailService.js";

// Process password reset request
const processReset = async (email) => {
  // Generate secure reset token
  const { token, passwordResetTokenHash, passwordResetExpiresAt } =
    createPasswordResetToken();

  // Generate email template
  const message = resetPasswordEmail(token);

  // Find active user and store reset token
  const user = await User.findOneAndUpdate(
    {
      email,
      isActive: true,
    },
    {
      $set: {
        passwordResetTokenHash,
        passwordResetExpiresAt,
      },
    },
    {
      returnDocument: "after",
      projection: {
        _id: 1,
        email: 1,
      },
    },
  );

  // Stop if account does not exist or is inactive
  if (!user) {
    return;
  }

  try {
    // Send password reset email
    await sendEmail({
      to: user.email,
      ...message,
    });
  } catch (error) {
    // Remove only the token belonging to this request
    await User.updateOne(
      {
        _id: user._id,
        passwordResetTokenHash,
      },
      {
        $unset: {
          passwordResetTokenHash: 1,
          passwordResetExpiresAt: 1,
        },
      },
    );

    throw error;
  }
};

// Request password reset
export const requestPasswordReset = (email) => {
  // Process asynchronously
  setImmediate(() => {
    processReset(email).catch(() => {
      console.error("Password reset processing failed");
    });
  });

  // Same response for all email addresses
  return "If an active account exists, a password reset link will be sent.";
};
// ========================================
// RESET PASSWORD SERVICE
// ========================================

export const resetPassword = async ({ token, newPassword }) => {
  const passwordResetTokenHash = hashResetToken(token);

  const invalidMessage = "Invalid or expired password reset link.";

  const filter = () => ({
    isActive: true,
    passwordResetTokenHash,
    passwordResetExpiresAt: {
      $gt: new Date(),
    },
  });

  // Verify reset token
  const user = await User.exists(filter());

  if (!user) {
    throw new ApiError(400, invalidMessage);
  }

  // Hash new password
  const password = await bcrypt.hash(newPassword, 12);

  // Update password and invalidate previous sessions
  const updatedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      ...filter(),
    },
    {
      $set: {
        password,
        passwordChangedAt: new Date(),
      },

      $unset: {
        passwordSetupRequired: 1,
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

  if (!updatedUser) {
    throw new ApiError(400, invalidMessage);
  }

  // Disconnect previous socket sessions
  await disconnectInvalidatedSessions(
    updatedUser._id,
    updatedUser.sessionVersion,
  );
  // Send password change security notification
  const notification = passwordChangedEmail();

  void sendEmail({
    to: updatedUser.email,
    ...notification,
  }).catch(() => {
    console.error("Password change notification failed");
  });
};
