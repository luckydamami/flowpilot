import { z } from "zod";

const passwordSchema = z
  .string()
  .min(8, "Password must contain at least 8 characters")
  .max(72, "Password is too long")
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password must not exceed 72 bytes",
  );

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(60, "Name must not exceed 60 characters"),

  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(254)
    .toLowerCase(),

  password: passwordSchema,
});

export const verifyEmailSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid verification token"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(254)
    .toLowerCase(),

  password: passwordSchema,
});

// Forgot password validation
export const forgotPasswordSchema = loginSchema.pick({
  email: true,
});

// Reset password validation
export const resetPasswordSchema = z
  .object({
    token: z.string().regex(/^[a-f0-9]{64}$/, "Invalid reset token"),

    newPassword: passwordSchema,

    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

// Resend verification email validation
export const resendVerificationSchema = loginSchema.pick({
  email: true,
});
