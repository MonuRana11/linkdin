import express from "express";
import helmet from "helmet";
import cors from "cors";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import routes from "./routes/index.js";
import sanitize from "./middleware/sanitize.js";
import { apiLimiter } from "./middleware/rateLimit.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();
app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: (origin, cb) => {
      // Allow same-origin / server-to-server (no Origin header) and the configured client only.
      const allowed = env.clientUrl.split(",").map((s) => s.trim());
      cb(null, !origin || allowed.includes(origin));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));
app.use(cookieParser());
app.use(sanitize);

app.get("/", (req, res) => res.json({ success: true, message: "LinkedIn Clone API is Active" }));
app.get("/health", (req, res) =>
  res.json({ success: true, status: "ok", db: mongoose.connection.readyState === 1 ? "connected" : "disconnected" })
);
app.use("/api", apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
