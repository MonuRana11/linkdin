import Notification from "../models/Notification.js";
import { emitToUser } from "../socket/index.js";

const TEXT = {
  connection_request: "sent you a connection request",
  connection_accepted: "accepted your connection request",
  like: "liked your post",
  comment: "commented on your post",
  message: "sent you a message",
};

/** Creates a notification and pushes it in real time. Never notifies a user about their own action. */
export const notify = async ({ recipient, sender, type, post }) => {
  if (String(recipient) === String(sender)) return null;

  const filter = { recipient, sender, type, ...(post && { post }) };
  // Likes: one notification per (sender, post). Messages: collapse unread ones from the same sender into a fresh one.
  if (type === "like" && (await Notification.exists(filter))) return null;
  if (type === "message") await Notification.deleteMany({ ...filter, read: false });

  const n = await Notification.create({ ...filter, text: TEXT[type] });
  const populated = await n.populate([
    { path: "sender", select: "firstName lastName username headline profilePicture" },
  ]);
  emitToUser(recipient, "notification:new", populated);
  return populated;
};
