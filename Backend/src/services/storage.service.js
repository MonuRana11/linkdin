import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary.js";
import AppError from "../utils/AppError.js";

const FOLDER = "linkedin-clone";

// Exposed as a mutable object so tests can substitute the network layer.
export const storage = {
  upload(buffer, folder) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: `${FOLDER}/${folder}`, resource_type: "image", transformation: [{ quality: "auto", fetch_format: "auto" }] },
        (err, result) => (err ? reject(err) : resolve(result))
      );
      stream.end(buffer);
    });
  },
  destroy(publicId) {
    return cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
  },
};

/** Uploads a multer file and returns {url, publicId}. */
export const uploadImage = async (file, folder) => {
  if (!file) throw new AppError("No image file provided", 400);
  if (!isCloudinaryConfigured() && !storage.__testing) {
    throw new AppError("Image uploads are not configured on the server (missing Cloudinary credentials)", 503);
  }
  try {
    const result = await storage.upload(file.buffer, folder);
    return { url: result.secure_url, publicId: result.public_id };
  } catch (err) {
    throw new AppError(`Image upload failed: ${err.message || "Cloudinary error"}`, 502);
  }
};

/** Best-effort cleanup of an old asset; never throws (a failed cleanup must not break the request). */
export const deleteImage = async (image) => {
  if (!image?.publicId) return;
  try {
    await storage.destroy(image.publicId);
  } catch (err) {
    console.error("Cloudinary cleanup failed:", err.message);
  }
};
