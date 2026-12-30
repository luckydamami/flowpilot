import asyncHandler from "../utils/asyncHandler.js";

import { getCookieOptions } from "../utils/generateToken.js";

import { verifyUserSession } from "../services/sessionService.js";

// Protect authenticated API routes
export const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.token;

  const { user } = await verifyUserSession(token, {
    onInvalidSession: () => {
      res.clearCookie("token", getCookieOptions());
    },
  });

  req.user = user;

  next();
});
