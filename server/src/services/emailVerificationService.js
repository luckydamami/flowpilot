import { createHmac, timingSafeEqual } from "node:crypto";
import User from "../models/User.js";
import { verificationEmail } from "../templates/verificationEmail.js";
import { welcomeEmail } from "../templates/welcomeEmail.js";
import ApiError from "../utils/ApiError.js";
import {
  createEmailVerificationToken,
  hashEmailVerificationToken,
} from "../utils/emailVerificationToken.js";
import { sendEmail } from "./emailService.js";
// Verification email resend cooldown - 60 seconds
const COOLDOWN_MS = 60_000;

// Bound to one link. The browser proof alone cannot redeem it or authorize a session.
function registrationProof(hash) {
  return createHmac("sha256", process.env.JWT_SECRET)
    .update("flowpilot:registration-browser:")
    .update(hash)
    .digest("hex");
}

export async function verifyEmail(token, proof) {
  const emailVerificationTokenHash = hashEmailVerificationToken(token);

  // Validate browser registration proof
  const sameBrowser =
    typeof proof === "string" &&
    /^[a-f0-9]{64}$/.test(proof) &&
    timingSafeEqual(
      Buffer.from(proof, "hex"),
      Buffer.from(registrationProof(emailVerificationTokenHash), "hex"),
    );

  const now = new Date();

  const passwordSetupRequired = !sameBrowser;

  // Atomically verify account and consume token
  const user = await User.findOneAndUpdate(
    {
      emailVerificationTokenHash,

      emailVerificationExpiresAt: {
        $gt: now,
      },

      emailVerificationStatus: "pending",

      isActive: true,
    },

    {
      $set: {
        emailVerificationStatus: "verified",
        emailVerifiedAt: now,
        passwordSetupRequired,
      },

      $unset: {
        emailVerificationTokenHash: 1,
        emailVerificationExpiresAt: 1,
        emailVerificationSentAt: 1,

        // Invalidate previous password reset requests
        passwordResetTokenHash: 1,
        passwordResetExpiresAt: 1,
      },

      $inc: {
        sessionVersion: 1,
      },
    },

    {
      returnDocument: "after",

      projection: {
        _id: 1,
        email: 1,
      },

      runValidators: true,
    },
  );

  // Invalid, expired or previously used token
  if (!user) {
    throw new ApiError(400, "Invalid or expired email verification link.");
  }

  // Send welcome email in background
  void Promise.resolve()
    .then(() =>
      sendEmail({
        to: user.email,
        ...welcomeEmail(passwordSetupRequired),
      }),
    )
    .catch(() => {
      console.error("Welcome email delivery failed");
    });

  return {
    passwordSetupRequired,
  };
}

export function requireVerifiedEmail(user) {
  const status = user.emailVerificationStatus;
  if (status === "verified" || status === "legacy") return;

  // Temporary compatibility for pre-migration records only. Never treat
  // an omitted projection, null, or an explicit pending value as legacy.
  if (
    status === undefined &&
    user.isNew === false &&
    user.isSelected("emailVerificationStatus")
  ) {
    return;
  }

  throw new ApiError(403, "Please verify your email before logging in.");
}
// ========================================
// ISSUE VERIFICATION EMAIL
// ========================================

async function issueVerification(identity, isRegistration) {
  const { token, emailVerificationTokenHash, emailVerificationExpiresAt } =
    createEmailVerificationToken();

  const message = verificationEmail(token);

  const proof = isRegistration
    ? registrationProof(emailVerificationTokenHash)
    : null;

  const now = new Date();

  // Both kinds of resend share the same atomic cooldown.
  const eligible = {
    ...identity,
    isActive: true,
    $or: [
      { emailVerificationSentAt: null },
      { emailVerificationSentAt: { $lte: new Date(now.getTime() - COOLDOWN_MS) } },
    ],
  };

  const previous = await User.findOneAndUpdate(
    { ...eligible, emailVerificationStatus: "pending" },

    {
      $set: {
        emailVerificationTokenHash,
        emailVerificationExpiresAt,
        emailVerificationSentAt: now,
      },
    },

    {
      returnDocument: "before",
    },
  ).select("email emailVerificationTokenHash emailVerificationExpiresAt");

  if (!previous) {
    if (isRegistration) return false;

    // A verified inbox may still need password setup. Resend instructions
    // without reopening verification or replacing an existing reset link.
    const setup = await User.findOneAndUpdate(
      {
        ...eligible,
        emailVerificationStatus: "verified",
        passwordSetupRequired: true,
      },
      { $set: { emailVerificationSentAt: now } },
      { returnDocument: "before" },
    ).select("email");

    if (!setup) return false;

    await sendEmail({
      to: setup.email,
      ...welcomeEmail(true),
      subject: "Finish setting up your FlowPilot password",
    });
    return true;
  }

  try {
    await sendEmail({
      to: previous.email,
      ...message,
    });
  } catch {
    // Restore previous valid token if delivery fails
    const oldHash = previous.emailVerificationTokenHash;

    const oldExpiry = previous.emailVerificationExpiresAt;

    const rollback =
      oldHash && oldExpiry > new Date()
        ? {
            $set: {
              emailVerificationTokenHash: oldHash,
              emailVerificationExpiresAt: oldExpiry,
            },
          }
        : {
            $unset: {
              emailVerificationTokenHash: 1,
              emailVerificationExpiresAt: 1,
            },
          };

    // Avoid replacing a newer verification token
    await User.updateOne(
      {
        _id: previous._id,
        emailVerificationStatus: "pending",
        emailVerificationTokenHash,
      },
      rollback,
    );

    console.error("Verification email delivery failed");

    return false;
  }

  return isRegistration ? { registrationProof: proof } : true;
}

// ========================================
// SEND REGISTRATION VERIFICATION EMAIL
// ========================================

export async function sendVerificationEmail(userId) {
  try {
    return await issueVerification({ _id: userId }, true);
  } catch {
    console.error("Verification email processing failed");

    return false;
  }
}

// ========================================
// RESEND VERIFICATION EMAIL
// ========================================

export function requestVerificationResend(email) {
  if (typeof email !== "string" || !email.trim()) {
    throw new ApiError(400, "A valid email address is required.");
  }

  const normalized = email.trim().toLowerCase();

  // Process email delivery in background
  setImmediate(() => {
    issueVerification({ email: normalized }, false).catch(() => {
      console.error("Verification resend processing failed");
    });
  });

  // Generic response to prevent account enumeration
  return "If account setup is incomplete, check your inbox for the next step.";
}
