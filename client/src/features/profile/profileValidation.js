import { z } from "zod";

import { registerSchema } from "../auth/authValidation.js";

// ========================================
// UPDATE PROFILE VALIDATION
// ========================================

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(60, "Name must not exceed 60 characters"),
});

// ========================================
// CHANGE PASSWORD VALIDATION
// ========================================

export const changePasswordSchema = z
  .object({
    currentPassword: registerSchema.shape.password,

    newPassword: registerSchema.shape.password,

    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })

  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "New password must be different from your current password",
    path: ["newPassword"],
  });
