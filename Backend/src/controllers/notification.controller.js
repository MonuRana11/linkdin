import Notification from "../models/Notification.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ok, parsePagination, pageMeta } from "../utils/response.js";
import { USER_FIELDS } from "../services/serializers.js";

export const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { limit: 20, max: 50 });
  const filter = { recipient: req.user._id };
  const [notifications, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("sender", USER_FIELDS),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, read: false }),
  ]);
  ok(res, { notifications, unreadCount: unread, pagination: pageMeta(page, limit, total) });
});

export const unreadCount = asyncHandler(async (req, res) =>
  ok(res, { count: await Notification.countDocuments({ recipient: req.user._id, read: false }) }));

export const markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id }, { read: true }, { new: true });
  if (!n) throw new AppError("Notification not found", 404);
  ok(res, { notification: n });
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });
  ok(res, {}, "All notifications marked as read");
});

export const remove = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.user._id });
  if (!n) throw new AppError("Notification not found", 404);
  ok(res, {}, "Notification deleted");
});
