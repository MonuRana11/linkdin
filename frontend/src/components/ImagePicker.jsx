import { toast } from "react-hot-toast";

export const MAX_IMAGE_MB = 5;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** Returns an error string or null. */
export const validateImage = (file) => {
  if (!file) return "No file selected";
  if (!IMAGE_TYPES.includes(file.type)) return "Please choose a JPEG, PNG, WEBP or GIF image";
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Image must be smaller than ${MAX_IMAGE_MB}MB`;
  return null;
};

export const pickValidImage = (e) => {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return null;
  const err = validateImage(file);
  if (err) { toast.error(err); return null; }
  return file;
};
