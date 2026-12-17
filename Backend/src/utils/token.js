import jwt from "jsonwebtoken";
import crypto from "crypto";
import { env } from "../config/env.js";

export const signToken = (id) => jwt.sign({ id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
export const verifyToken = (token) => jwt.verify(token, env.jwtSecret);

export const cookieOptions = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: env.isProd ? "none" : "lax",
  maxAge: env.cookieDays * 24 * 60 * 60 * 1000,
  path: "/",
});

export const sendAuthCookie = (res, userId) => {
  const token = signToken(userId);
  res.cookie("token", token, cookieOptions());
  return token;
};

export const clearAuthCookie = (res) => {
  const { maxAge, ...opts } = cookieOptions();
  res.clearCookie("token", opts);
};

export const createResetToken = () => {
  const raw = crypto.randomBytes(32).toString("hex");
  const hashed = crypto.createHash("sha256").update(raw).digest("hex");
  return { raw, hashed };
};
export const hashToken = (raw) => crypto.createHash("sha256").update(raw).digest("hex");
