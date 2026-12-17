import Connection from "../models/Connection.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ok, created } from "../utils/response.js";
import { pairKey } from "../utils/pair.js";
import { notify } from "../services/notification.service.js";
import { USER_FIELDS } from "../services/serializers.js";
import { isOnline } from "../socket/index.js";

export const sendRequest = asyncHandler(async (req, res) => {
  const to = req.params.userId;
  if (String(to) === String(req.user._id)) throw new AppError("You cannot connect with yourself", 400);
  const target = await User.findById(to);
  if (!target || !target.active) throw new AppError("User not found", 404);

  const existing = await Connection.findOne({ pairKey: pairKey(req.user._id, to) });
  if (existing) {
    throw new AppError(existing.status === "accepted" ? "You are already connected" : "A connection request already exists", 409);
  }
  const connection = await Connection.create({ requester: req.user._id, recipient: to, pairKey: pairKey(req.user._id, to) });
  await notify({ recipient: to, sender: req.user._id, type: "connection_request" });
  created(res, { connection }, "Connection request sent");
});

const getForRecipient = async (id, user) => {
  const c = await Connection.findById(id);
  if (!c) throw new AppError("Connection request not found", 404);
  if (String(c.recipient) !== String(user._id)) throw new AppError("Not allowed to respond to this request", 403);
  if (c.status !== "pending") throw new AppError("Request is no longer pending", 400);
  return c;
};

export const acceptRequest = asyncHandler(async (req, res) => {
  const c = await getForRecipient(req.params.id, req.user);
  c.status = "accepted";
  await c.save();
  await notify({ recipient: c.requester, sender: req.user._id, type: "connection_accepted" });
  ok(res, { connection: c }, "Connection accepted");
});

export const rejectRequest = asyncHandler(async (req, res) => {
  const c = await getForRecipient(req.params.id, req.user);
  await c.deleteOne();
  ok(res, {}, "Connection request rejected");
});

export const cancelRequest = asyncHandler(async (req, res) => {
  const c = await Connection.findById(req.params.id);
  if (!c) throw new AppError("Connection request not found", 404);
  if (String(c.requester) !== String(req.user._id)) throw new AppError("Not allowed to cancel this request", 403);
  if (c.status !== "pending") throw new AppError("Request is no longer pending", 400);
  await c.deleteOne();
  ok(res, {}, "Connection request cancelled");
});

export const removeConnection = asyncHandler(async (req, res) => {
  const c = await Connection.findOne({ pairKey: pairKey(req.user._id, req.params.userId), status: "accepted" });
  if (!c) throw new AppError("Connection not found", 404);
  await c.deleteOne();
  ok(res, {}, "Connection removed");
});

export const pendingReceived = asyncHandler(async (req, res) => {
  const requests = await Connection.find({ recipient: req.user._id, status: "pending" })
    .sort({ createdAt: -1 }).populate("requester", USER_FIELDS);
  ok(res, { requests });
});

export const pendingSent = asyncHandler(async (req, res) => {
  const requests = await Connection.find({ requester: req.user._id, status: "pending" })
    .sort({ createdAt: -1 }).populate("recipient", USER_FIELDS);
  ok(res, { requests });
});

export const listConnections = asyncHandler(async (req, res) => {
  const me = String(req.user._id);
  const rows = await Connection.find({ status: "accepted", $or: [{ requester: me }, { recipient: me }] })
    .sort({ updatedAt: -1 }).populate("requester recipient", USER_FIELDS);
  const connections = rows.map((c) => {
    const other = String(c.requester._id) === me ? c.recipient : c.requester;
    return { connectionId: c._id, since: c.updatedAt, user: other, online: isOnline(other._id) };
  });
  ok(res, { connections });
});
