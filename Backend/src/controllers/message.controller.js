import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ok, created, parsePagination, pageMeta } from "../utils/response.js";
import { pairKey } from "../utils/pair.js";
import { emitToUser, isOnline } from "../socket/index.js";
import { notify } from "../services/notification.service.js";
import { USER_FIELDS } from "../services/serializers.js";

export const sendMessage = asyncHandler(async (req, res) => {
  const { to, content } = req.body;
  if (String(to) === String(req.user._id)) throw new AppError("You cannot message yourself", 400);
  if (!(await User.exists({ _id: to, active: true }))) throw new AppError("User not found", 404);

  const key = pairKey(req.user._id, to);
  const conversation = await Conversation.findOneAndUpdate(
    { pairKey: key },
    { $setOnInsert: { participants: [req.user._id, to], pairKey: key } },
    { upsert: true, new: true }
  );
  const message = await Message.create({ conversation: conversation._id, sender: req.user._id, receiver: to, content });
  conversation.lastMessage = message._id;
  conversation.lastMessageAt = message.createdAt;
  await conversation.save();

  emitToUser(to, "message:new", message);
  emitToUser(req.user._id, "message:sent", message);
  await notify({ recipient: to, sender: req.user._id, type: "message" });
  created(res, { message }, "Message sent");
});

export const listConversations = asyncHandler(async (req, res) => {
  const me = req.user._id;
  const conversations = await Conversation.find({ participants: me })
    .sort({ lastMessageAt: -1 })
    .populate("participants", `${USER_FIELDS} lastSeen`)
    .populate("lastMessage")
    .lean();
  const unread = await Message.aggregate([
    { $match: { receiver: me, readAt: null } },
    { $group: { _id: "$conversation", count: { $sum: 1 } } },
  ]);
  const unreadMap = Object.fromEntries(unread.map((u) => [String(u._id), u.count]));
  const items = conversations.map((c) => {
    const other = c.participants.find((p) => String(p._id) !== String(me));
    return {
      _id: c._id, user: other, lastMessage: c.lastMessage, lastMessageAt: c.lastMessageAt,
      unreadCount: unreadMap[String(c._id)] || 0, online: isOnline(other._id),
    };
  });
  ok(res, { conversations: items });
});

export const getHistory = asyncHandler(async (req, res) => {
  const other = req.params.userId;
  const conversation = await Conversation.findOne({ pairKey: pairKey(req.user._id, other) });
  if (!conversation) return ok(res, { messages: [], pagination: pageMeta(1, 30, 0) });

  const { page, limit, skip } = parsePagination(req.query, { limit: 30, max: 100 });
  const [messages, total] = await Promise.all([
    Message.find({ conversation: conversation._id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Message.countDocuments({ conversation: conversation._id }),
  ]);

  // Opening the thread marks incoming messages as read and tells the sender.
  const read = await Message.updateMany({ conversation: conversation._id, receiver: req.user._id, readAt: null }, { readAt: new Date() });
  if (read.modifiedCount) emitToUser(other, "message:read", { by: String(req.user._id), conversation: String(conversation._id) });

  ok(res, { messages: messages.reverse(), pagination: pageMeta(page, limit, total) });
});

export const markRead = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({ pairKey: pairKey(req.user._id, req.params.userId) });
  if (!conversation) throw new AppError("Conversation not found", 404);
  const r = await Message.updateMany({ conversation: conversation._id, receiver: req.user._id, readAt: null }, { readAt: new Date() });
  if (r.modifiedCount) emitToUser(req.params.userId, "message:read", { by: String(req.user._id), conversation: String(conversation._id) });
  ok(res, { updated: r.modifiedCount });
});

export const unreadCount = asyncHandler(async (req, res) => {
  ok(res, { count: await Message.countDocuments({ receiver: req.user._id, readAt: null }) });
});
