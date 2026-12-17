import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

const make = (max, windowMs, message) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message },
    skip: () => env.isTest && !process.env.TEST_RATE_LIMIT,
  });

export const apiLimiter = make(600, 15 * 60 * 1000, "Too many requests, please try again later");
export const authLimiter = make(env.authRateLimitMax, 15 * 60 * 1000, "Too many attempts, please try again in 15 minutes");
