import jwt from "jsonwebtoken";
import { createHash } from "node:crypto";
import RevokedToken from "../models/RevokedToken.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

import { requireVerifiedEmail } from "./emailVerificationService.js";

// Generate token fingerprint
const hashSessionToken = (token) => {
  return createHash("sha256").update(token).digest("hex");
};

// Revoke current login token
export const revokeSessionToken = async (token) => {
  if (!token) return;

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    // Invalid or expired tokens are already unusable
    return;
  }

  if (!Number.isSafeInteger(decoded.exp)) return;

  const tokenHash = hashSessionToken(token);

  await RevokedToken.updateOne(
    { tokenHash },
    {
      $setOnInsert: {
        tokenHash,
        expiresAt: new Date(decoded.exp * 1000),
      },
    },
    { upsert: true },
  );
};

// Verify authenticated user session
export const verifyUserSession = async (token, { onInvalidSession } = {}) => {
  // Check token availability
  if (!token) {
    throw new ApiError(401, "Unauthorized. Please login first");
  }

  let decoded;

  // Verify JWT signature and expiration
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"],
    });
  } catch {
    throw new ApiError(401, "Invalid or expired token. Please login again");
  }

  // Reject revoked login sessions
  const revoked = await RevokedToken.exists({
    tokenHash: hashSessionToken(token),
  });

  if (revoked) {
    onInvalidSession?.();

    throw new ApiError(401, "Session expired. Please login again.");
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
    onInvalidSession?.();

    throw new ApiError(401, "Session expired. Please login again");
  }

  // Verify password setup
  if (user.passwordSetupRequired) {
    onInvalidSession?.();

    throw new ApiError(
      401,
      "Please complete your password setup before signing in.",
    );
  }

  // Verify email status
  requireVerifiedEmail(user);

  return {
    user,
    sessionVersion: currentVersion,
    expiresAt: decoded.exp,
  };
};
