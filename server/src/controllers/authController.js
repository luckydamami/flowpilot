import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { disconnectSocketSession } from "../services/socketService.js";
import generateToken, { getCookieOptions } from "../utils/generateToken.js";
import { VERIFICATION_TTL_MS } from "../utils/emailVerificationToken.js";

import { revokeSessionToken } from "../services/sessionService.js";
import {
  requireVerifiedEmail,
  sendVerificationEmail,
  requestVerificationResend,
  verifyEmail as verifyEmailService,
} from "../services/emailVerificationService.js";
import {
  requestPasswordReset,
  resetPassword as resetPasswordService,
} from "../services/passwordResetService.js";

const registrationCookie =
  process.env.NODE_ENV === "production"
    ? "__Host-flowpilot-registration"
    : "flowpilot-registration";

// ========================================
// REGISTER USER
// POST /api/auth/register
// ========================================

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ApiError(409, "Email already registered");
  }

  const user = await User.create({
    name,
    email,
    password,
    emailVerificationStatus: "pending",
  });
  const delivery = await sendVerificationEmail(user._id);
  const verificationEmailSent = Boolean(delivery);
  if (delivery) {
    res.cookie(registrationCookie, delivery.registrationProof, {
      ...getCookieOptions(),
      maxAge: VERIFICATION_TTL_MS,
    });
  }
  res.status(201).json({
    success: true,
    message: verificationEmailSent
      ? "Account created. Please check your email to verify your account."
      : "Account created, but the verification email could not be sent.",

    data: {
      verificationEmailSent,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        emailVerificationStatus: user.emailVerificationStatus,
        createdAt: user.createdAt,
      },
    },
  });
});

// ========================================
// VERIFY EMAIL
// POST /api/auth/verify-email
// ========================================

export const verifyEmail = asyncHandler(async (req, res) => {
  const { passwordSetupRequired } = await verifyEmailService(
    req.body.token,
    req.cookies[registrationCookie],
  );

  if (!passwordSetupRequired) {
    res.clearCookie(registrationCookie, getCookieOptions());
  }

  res.status(200).json({
    success: true,
    message: passwordSetupRequired
      ? "Email verified. Use Forgot Password to set your password before signing in."
      : "Email verified. Please sign in.",
    data: {
      passwordSetupRequired,
    },
  });
});

// ========================================
// LOGIN USER
// POST /api/auth/login
// ========================================

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({
    email,
  }).select("+password +sessionVersion +passwordSetupRequired");

  if (!user || !user.isActive) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordCorrect = await user.comparePassword(password);

  if (!isPasswordCorrect || user.passwordSetupRequired) {
    throw new ApiError(401, "Invalid email or password");
  }

  requireVerifiedEmail(user);
  generateToken(res, user._id, user.sessionVersion);

  res.status(200).json({
    success: true,
    message: "Login successful",

    data: {
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        createdAt: user.createdAt,
      },
    },
  });
});

// ========================================
// LOGOUT USER
// POST /api/auth/logout
// ========================================
export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.token;

  try {
    // Invalidate current login token
    await revokeSessionToken(token);
  } finally {
    // Always clear authentication cookie
    res.clearCookie("token", getCookieOptions());

    // Disconnect current session sockets
    disconnectSocketSession(token);
  }

  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
});

// ========================================
// GET CURRENT USER
// GET /api/auth/me
// ========================================

export const getCurrentUser = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: "User fetched successfully",

    data: {
      user: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        avatar: req.user.avatar,

        emailVerificationStatus: req.user.emailVerificationStatus,

        emailVerifiedAt: req.user.emailVerifiedAt ?? null,

        createdAt: req.user.createdAt,
      },
    },
  });
});

// ========================================
// FORGOT PASSWORD
// POST /api/auth/forgot-password
// ========================================

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const message = requestPasswordReset(email);

  res.status(202).json({
    success: true,
    message,
  });
});
// ========================================
// RESET PASSWORD
// POST /api/auth/reset-password
// ========================================

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;

  // Reset password and invalidate previous sessions
  await resetPasswordService({
    token,
    newPassword,
  });

  // Clear existing authentication cookie
  res.clearCookie("token", getCookieOptions());

  res.status(200).json({
    success: true,
    message: "Password reset successfully. Please login again.",
  });
});

// ========================================
// RESEND VERIFICATION EMAIL
// POST /api/auth/resend-verification
// ========================================

export const resendVerificationEmail = asyncHandler(async (req, res) => {
  const { email } = req.body;

  const message = requestVerificationResend(email);

  res.status(202).json({
    success: true,
    message,
  });
});
