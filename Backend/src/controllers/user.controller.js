import User from "../models/User.js";
import Connection from "../models/Connection.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ok } from "../utils/response.js";
import { uploadImage, deleteImage } from "../services/storage.service.js";
import { isOnline } from "../socket/index.js";

const isObjectId = (v) => /^[a-f\d]{24}$/i.test(v);

export const getUser = asyncHandler(async (req, res) => {
  const { idOrUsername } = req.params;
  const user = await User.findOne(isObjectId(idOrUsername) ? { _id: idOrUsername } : { username: idOrUsername.toLowerCase() });
  if (!user || !user.active) throw new AppError("User not found", 404);

  const obj = user.toJSON();
  const isSelf = String(user._id) === String(req.user._id);
  if (!isSelf) {
    delete obj.phone; // private contact detail
    delete obj.email;
  }
  const [connectionsCount, relation] = await Promise.all([
    Connection.countDocuments({ status: "accepted", $or: [{ requester: user._id }, { recipient: user._id }] }),
    isSelf ? null : Connection.findOne({ $or: [{ requester: req.user._id, recipient: user._id }, { requester: user._id, recipient: req.user._id }] }),
  ]);
  let connectionStatus = isSelf ? "self" : "none";
  if (relation) {
    connectionStatus = relation.status === "accepted" ? "connected" : String(relation.requester) === String(req.user._id) ? "pending_sent" : "pending_received";
  }
  ok(res, { user: obj, connectionsCount, connectionStatus, connectionId: relation?._id || null, online: isOnline(user._id) });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { socialLinks, ...rest } = req.body;
  Object.assign(req.user, rest);
  if (socialLinks) Object.assign(req.user.socialLinks, socialLinks);
  await req.user.save();
  ok(res, { user: req.user }, "Profile updated");
});

const imageUpdater = (field, folder) =>
  asyncHandler(async (req, res) => {
    const uploaded = await uploadImage(req.file, folder);
    const old = req.user[field];
    req.user[field] = uploaded;
    await req.user.save();
    await deleteImage(old); // remove replaced asset only after the new one is saved
    ok(res, { user: req.user }, "Image updated");
  });

export const updateAvatar = imageUpdater("profilePicture", "avatars");
export const updateCover = imageUpdater("coverImage", "covers");

export const removeImage = (field) =>
  asyncHandler(async (req, res) => {
    const old = req.user[field];
    req.user[field] = { url: "", publicId: "" };
    await req.user.save();
    await deleteImage(old);
    ok(res, { user: req.user }, "Image removed");
  });

export const addSkill = asyncHandler(async (req, res) => {
  const skill = req.body.skill;
  if (req.user.skills.some((s) => s.toLowerCase() === skill.toLowerCase())) throw new AppError("Skill already added", 409);
  if (req.user.skills.length >= 50) throw new AppError("You can add up to 50 skills", 400);
  req.user.skills.push(skill);
  await req.user.save();
  ok(res, { user: req.user }, "Skill added");
});

export const removeSkill = asyncHandler(async (req, res) => {
  const before = req.user.skills.length;
  req.user.skills = req.user.skills.filter((s) => s.toLowerCase() !== req.params.skill.toLowerCase());
  if (req.user.skills.length === before) throw new AppError("Skill not found", 404);
  await req.user.save();
  ok(res, { user: req.user }, "Skill removed");
});

const subdocCrud = (field, label) => ({
  add: asyncHandler(async (req, res) => {
    req.user[field].push(req.body);
    await req.user.save();
    ok(res, { user: req.user }, `${label} added`);
  }),
  update: asyncHandler(async (req, res) => {
    const item = req.user[field].id(req.params.itemId);
    if (!item) throw new AppError(`${label} not found`, 404);
    item.set(req.body);
    await req.user.save();
    ok(res, { user: req.user }, `${label} updated`);
  }),
  remove: asyncHandler(async (req, res) => {
    const item = req.user[field].id(req.params.itemId);
    if (!item) throw new AppError(`${label} not found`, 404);
    item.deleteOne();
    await req.user.save();
    ok(res, { user: req.user }, `${label} removed`);
  }),
});
export const education = subdocCrud("education", "Education");
export const experience = subdocCrud("experience", "Experience");

// People you may know: users with no existing relation, ranked by mutual connections.
export const suggestions = asyncHandler(async (req, res) => {
  const me = req.user._id;
  const relations = await Connection.find({ $or: [{ requester: me }, { recipient: me }] }).lean();
  const excluded = new Set([String(me)]);
  const myConnections = new Set();
  relations.forEach((r) => {
    const other = String(r.requester) === String(me) ? String(r.recipient) : String(r.requester);
    excluded.add(other);
    if (r.status === "accepted") myConnections.add(other);
  });

  let mutualMap = {};
  if (myConnections.size) {
    const second = await Connection.find({
      status: "accepted",
      $or: [{ requester: { $in: [...myConnections] } }, { recipient: { $in: [...myConnections] } }],
    }).lean();
    second.forEach((r) => {
      [String(r.requester), String(r.recipient)].forEach((id) => {
        if (!excluded.has(id)) mutualMap[id] = (mutualMap[id] || 0) + 1;
      });
    });
  }

  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 30);
  const candidates = await User.find({ _id: { $nin: [...excluded] }, active: true })
    .select("firstName lastName username headline profilePicture location")
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
  const ranked = candidates
    .map((u) => ({ ...u, mutualConnections: mutualMap[String(u._id)] || 0 }))
    .sort((a, b) => b.mutualConnections - a.mutualConnections)
    .slice(0, limit);
  ok(res, { users: ranked });
});
