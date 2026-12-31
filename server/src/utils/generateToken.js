import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";

export const getCookieOptions = () => {
  return {
    httpOnly: true,

    secure: process.env.NODE_ENV === "production",

    sameSite:
      process.env.NODE_ENV === "production" &&
      process.env.COOKIE_CROSS_SITE === "true"
        ? "none"
        : "lax",

    path: "/",
  };
};

const generateToken = (res, userId, sessionVersion = 0) => {
  const token = jwt.sign(
    {
      userId: userId.toString(),
      sessionVersion,
    },
    process.env.JWT_SECRET,
    {
      algorithm: "HS256",
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
      jwtid: randomUUID(),
    },
  );

  const cookieDays = Number(process.env.COOKIE_EXPIRES_IN || 7);

  res.cookie("token", token, {
    ...getCookieOptions(),

    maxAge: cookieDays * 24 * 60 * 60 * 1000,
  });

  return token;
};

export default generateToken;
