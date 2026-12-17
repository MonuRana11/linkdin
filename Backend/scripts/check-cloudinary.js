// Live Cloudinary check - run on a machine with internet: `npm run check:cloudinary`
import "../src/config/env.js";
import cloudinary, { isCloudinaryConfigured } from "../src/config/cloudinary.js";

if (!isCloudinaryConfigured()) {
  console.error("Cloudinary env vars missing (CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET)");
  process.exit(1);
}
// 1x1 transparent PNG
const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
try {
  const ping = await cloudinary.api.ping();
  console.log("ping:", ping.status);
  const up = await cloudinary.uploader.upload(png, { folder: "linkedin-clone/healthcheck" });
  console.log("upload OK:", up.secure_url);
  const del = await cloudinary.uploader.destroy(up.public_id);
  console.log("cleanup:", del.result);
  console.log("Cloudinary integration is working.");
} catch (e) {
  console.error("Cloudinary check FAILED:", e.message || e);
  process.exit(1);
}
