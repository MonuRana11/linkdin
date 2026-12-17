import multer from "multer";
import AppError from "../utils/AppError.js";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const fileFilter = (req, file, cb) => {
  if (!ALLOWED.includes(file.mimetype)) {
    return cb(new AppError("Only JPEG, PNG, WEBP or GIF images are allowed", 400));
  }
  cb(null, true);
};

// Files are kept in memory and streamed to Cloudinary - nothing is written to disk.
export const imageUpload = (field) =>
  multer({ storage: multer.memoryStorage(), fileFilter, limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } }).single(field);
