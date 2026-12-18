import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
dotenv.config();

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

const isTest = process.env.NODE_ENV === "test";

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  isTest,
  port: Number(process.env.PORT) || 9080,
  mongoUri: isTest
    ? process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/linkedin_clone_test"
    : process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET || (isTest ? "test-secret" : undefined),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  cookieDays: Number(process.env.COOKIE_EXPIRES_DAYS) || 7,
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  // Built frontend (frontend/dist). When it exists the API also serves the website (single-origin deploy).
  frontendDist: path.resolve(backendRoot, process.env.FRONTEND_DIST || "../frontend/dist"),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.SMTP_FROM || "LinkedIn Clone <no-reply@example.com>",
  },
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 30,
};

export const assertEnv = () => {
  const missing = [];
  if (!env.mongoUri) missing.push("MONGO_URI");
  if (!env.jwtSecret) missing.push("JWT_SECRET");
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
};
