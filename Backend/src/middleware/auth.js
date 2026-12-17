import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { verifyToken } from "../utils/token.js";

const extractToken = (req) =>
  req.cookies?.token ||
  (req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null);

export const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) throw new AppError("Not authenticated. Please log in.", 401);
  const decoded = verifyToken(token);
  const user = await User.findById(decoded.id);
  if (!user || !user.active) throw new AppError("User no longer exists or is deactivated", 401);
  req.user = user;
  next();
});

export const restrictTo = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return next(new AppError("You do not have permission to perform this action", 403));
  }
  next();
};
