import http from "http";
import { env, assertEnv } from "./config/env.js";
import { connectDB } from "./config/db.js";
import { isCloudinaryConfigured } from "./config/cloudinary.js";
import { initSocket } from "./socket/index.js";
import app from "./app.js";

const start = async () => {
  assertEnv();
  await connectDB();
  console.log("MongoDB connected");
  const server = http.createServer(app);
  initSocket(server);
  server.listen(env.port, () => {
    console.log(`API running on http://localhost:${env.port} (${env.nodeEnv})`);
    if (!isCloudinaryConfigured()) console.warn("Cloudinary is NOT configured - image uploads will return 503");
  });
  const shutdown = () => server.close(() => process.exit(0));
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
};

start().catch((err) => {
  console.error("Failed to start server:", err.message);
  process.exit(1);
});
