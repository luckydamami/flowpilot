import { createHash, randomBytes } from "node:crypto";

// Token configuration
const TOKEN_BYTES = 32;

export const VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;

// Hash email verification token
export const hashEmailVerificationToken = (token) => {
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    throw new TypeError("Invalid verification token format");
  }

  return createHash("sha256")
    .update("email-verification:")
    .update(token, "utf8")
    .digest("hex");
};

// Generate email verification token
export const createEmailVerificationToken = () => {
  const token = randomBytes(TOKEN_BYTES).toString("hex");

  return {
    token,

    emailVerificationTokenHash: hashEmailVerificationToken(token),

    emailVerificationExpiresAt: new Date(Date.now() + VERIFICATION_TTL_MS),
  };
};
