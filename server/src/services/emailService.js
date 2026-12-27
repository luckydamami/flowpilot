import { z } from "zod";

import createEmailTransporter from "../config/email.js";
import ApiError from "../utils/ApiError.js";

// Email validation schema
const emailSchema = z.object({
  to: z.string().trim().email("Invalid recipient email"),

  subject: z
    .string()
    .trim()
    .min(1, "Email subject is required")
    .max(200)
    .regex(/^[^\r\n]+$/, "Invalid email subject"),

  text: z.string().trim().min(1, "Email text is required"),

  html: z.string().trim().min(1, "Email HTML is required"),
});

// Reuse transporter instance
let transporter;

const getTransporter = () => {
  if (!transporter) {
    transporter = createEmailTransporter();
  }

  return transporter;
};

// Send email
export const sendEmail = async ({ to, subject, text, html } = {}) => {
  const validation = emailSchema.safeParse({
    to,
    subject,
    text,
    html,
  });

  if (!validation.success) {
    throw new ApiError(400, validation.error.issues[0].message);
  }

  const senderName = process.env.EMAIL_FROM_NAME;
  const senderAddress = process.env.EMAIL_FROM_ADDRESS;

  if (
    !senderName?.trim() ||
    /[\r\n]/.test(senderName) ||
    !z.string().email().safeParse(senderAddress).success
  ) {
    throw new ApiError(500, "Email sender is not configured correctly");
  }

  const mailOptions = {
    from: {
      name: senderName,
      address: senderAddress,
    },

    to: validation.data.to,
    subject: validation.data.subject,
    text: validation.data.text,
    html: validation.data.html,

    disableFileAccess: true,
    disableUrlAccess: true,
  };

  try {
    const emailTransporter = getTransporter();

    const info = await emailTransporter.sendMail(mailOptions);

    return {
      success: true,
      messageId: info.messageId,

      ...(process.env.EMAIL_TRANSPORT === "stream" &&
        process.env.NODE_ENV !== "production" && {
          preview: info.message,
        }),
    };
  } catch {
    throw new ApiError(502, "Unable to send email. Please try again later");
  }
};
