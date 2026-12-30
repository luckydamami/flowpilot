import mongoose from "mongoose";
import { createHash } from "node:crypto";

// Generate a user-specific Socket.IO room
export const getUserRoom = (userId) => {
  if (!mongoose.isObjectIdOrHexString(userId)) {
    throw new Error("Invalid socket user ID");
  }

  return `user:${String(userId).toLowerCase()}`;
};

// Generate private session-specific room
export const getSessionRoom = (token) => {
  if (typeof token !== "string" || !token) {
    throw new Error("Invalid session token");
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");

  return `session:${tokenHash}`;
};
