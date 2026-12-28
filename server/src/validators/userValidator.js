import { z } from "zod";

import { loginSchema } from "./authValidator.js";

// ========================================
// UPDATE PROFILE VALIDATION
// ========================================

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters")
      .max(60, "Name must not exceed 60 characters"),
  })
  .strict();

// ========================================
// CHANGE PASSWORD VALIDATION
// ========================================

export const changePasswordSchema = z
  .object({
    currentPassword: loginSchema.shape.password,

    newPassword: loginSchema.shape.password,

    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .strict()

  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from your current password",
    path: ["newPassword"],
  });
