import { createHash, randomBytes } from "node:crypto";

// Token configuration
const TOKEN_BYTES = 32;
const RESET_TTL_MS = 15 * 60 * 1000;

// Generate secure random token
export const generateResetToken = () => {
  return randomBytes(TOKEN_BYTES).toString("hex");
};

// Hash reset token using SHA-256
export const hashResetToken = (token) => {
  return createHash("sha256").update(token, "utf8").digest("hex");
};

// Generate complete password reset token data
export const createPasswordResetToken = () => {
  const token = generateResetToken();

  return {
    token,

    passwordResetTokenHash: hashResetToken(token),

    passwordResetExpiresAt: new Date(Date.now() + RESET_TTL_MS),
  };
};
