import rateLimit from "express-rate-limit";

export const verifyEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many verification attempts. Please try again after 15 minutes.",
  },
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 10,

  standardHeaders: true,

  legacyHeaders: false,

  skipSuccessfulRequests: true,

  message: {
    success: false,
    message: "Too many login attempts. Please try again after 15 minutes.",
  },
});

// Forgot password rate limiter - per IP
export const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 5,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many password reset requests. Please try again after 15 minutes.",
  },
});

// Forgot password rate limiter - per email
export const forgotPasswordEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 3,

  keyGenerator: (req) => `forgot-password:${req.body.email}`,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many password reset requests. Please try again after 15 minutes.",
  },
});

// Reset password rate limiter - per IP
export const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 10,

  standardHeaders: true,

  legacyHeaders: false,

  skipSuccessfulRequests: false,

  message: {
    success: false,
    message:
      "Too many password reset attempts. Please try again after 15 minutes.",
  },
});
// Resend verification email - IP based limiter
export const resendVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 5,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many verification requests. Please try again after 15 minutes.",
  },
});

// Resend verification email - Email based limiter
export const resendVerificationEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 3,

  keyGenerator: (req) => `resend-verification:${req.body.email}`,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many verification requests. Please try again after 15 minutes.",
  },
});

// Avatar management rate limiter
export const avatarLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 10,

  standardHeaders: true,

  legacyHeaders: false,

  keyGenerator: (req) => {
    return `avatar:${req.user._id}`;
  },

  message: {
    success: false,
    message: "Too many avatar requests. Please try again after 15 minutes.",
    errors: [],
  },
});
// Change password rate limiter
export const changePasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 5,

  standardHeaders: true,

  legacyHeaders: false,

  keyGenerator: (req) => {
    return `change-password:${req.user._id}`;
  },

  message: {
    success: false,
    message:
      "Too many password change attempts. Please try again after 15 minutes.",
    errors: [],
  },
});
// AI task generation limiter - per authenticated user
export const aiTaskGenerationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,

  max: 5,

  keyGenerator: (req) => `ai-generation:${req.user._id}`,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: "AI generation limit reached. Please try again after 15 minutes.",
  },
});
