import { z } from "zod";

// Notification query validation
export const notificationQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),

    limit: z.coerce.number().int().min(1).max(50).default(10),

    status: z.enum(["all", "read", "unread"]).default("all"),
  })
  .strict();
// Notification ID validation
export const notificationParamsSchema = z
  .object({
    notificationId: z
      .string()
      .regex(/^[a-fA-F0-9]{24}$/, "Invalid notification ID"),
  })
  .strict();
