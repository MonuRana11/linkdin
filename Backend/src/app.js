import fs from "fs";
import path from "path";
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

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https://res.cloudinary.com"],
        connectSrc: ["'self'", "ws:", "wss:"],
        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
        upgradeInsecureRequests: env.isProd ? [] : null,
      },
    },
  })
);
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

const indexHtml = path.join(env.frontendDist, "index.html");
const servesFrontend = fs.existsSync(indexHtml);
if (!servesFrontend) app.get("/", (req, res) => res.json({ success: true, message: "LinkedIn Clone API is Active" }));
app.get("/health", (req, res) =>
  res.json({ success: true, status: "ok", db: mongoose.connection.readyState === 1 ? "connected" : "disconnected" })
);
app.use("/api", apiLimiter, routes);

// Single-origin deploy: serve the built React app and fall back to index.html for client-side routes.
if (servesFrontend) {
  app.use(express.static(env.frontendDist, { index: false, maxAge: "1h" }));
  app.get(/^\/(?!api\/|socket\.io\/|health$).*/, (req, res) => res.sendFile(indexHtml));
}

app.use(notFound);
app.use(errorHandler);

export default app;
