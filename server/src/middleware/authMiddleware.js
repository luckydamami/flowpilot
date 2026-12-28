import jwt from "jsonwebtoken";

import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

import { getCookieOptions } from "../utils/generateToken.js";

import { requireVerifiedEmail } from "../services/emailVerificationService.js";

export const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies.token;

  if (!token) {
    throw new ApiError(401, "Unauthorized. Please login first");
  }

  let decoded;

  // Verify JWT
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    throw new ApiError(401, "Invalid or expired token. Please login again");
  }

  // Find authenticated user
  const user = await User.findById(decoded.userId).select(
    "+sessionVersion +passwordSetupRequired",
  );

  // Check account availability
  if (!user || !user.isActive) {
    throw new ApiError(401, "User account is unavailable");
  }

  // Verify session version
  const tokenVersion = decoded.sessionVersion ?? 0;

  const currentVersion = user.sessionVersion ?? 0;

  if (
    !Number.isSafeInteger(tokenVersion) ||
    tokenVersion < 0 ||
    tokenVersion !== currentVersion
  ) {
    res.clearCookie("token", getCookieOptions());

    throw new ApiError(401, "Session expired. Please login again");
  }

  // Prevent access until password setup is complete
  if (user.passwordSetupRequired) {
    res.clearCookie("token", getCookieOptions());

    throw new ApiError(
      401,
      "Please complete your password setup before signing in.",
    );
  }

  // Verify email status
  requireVerifiedEmail(user);

  req.user = user;

  next();
});
