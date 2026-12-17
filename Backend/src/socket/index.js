import { Server } from "socket.io";
import cookie from "cookie";
import User from "../models/User.js";
import { verifyToken } from "../utils/token.js";
import { env } from "../config/env.js";

let io = null;
const online = new Map(); // userId -> open socket count

export const getIO = () => io;
export const isOnline = (userId) => (online.get(String(userId)) || 0) > 0;
export const onlineIds = () => [...online.keys()];

export const emitToUser = (userId, event, payload) => {
  if (io) io.to(`user:${userId}`).emit(event, payload);
};

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: { origin: env.clientUrl, credentials: true },
  });

  io.use((socket, next) => {
    try {
      const cookies = cookie.parse(socket.handshake.headers.cookie || "");
      const token = cookies.token || socket.handshake.auth?.token;
      if (!token) return next(new Error("Not authenticated"));
      socket.userId = verifyToken(token).id;
      next();
    } catch {
      next(new Error("Invalid token"));
    }
  });

  io.on("connection", (socket) => {
    const id = String(socket.userId);
    socket.join(`user:${id}`);
    const wasOffline = !isOnline(id);
    online.set(id, (online.get(id) || 0) + 1);
    if (wasOffline) socket.broadcast.emit("presence", { userId: id, online: true });
    socket.emit("presence:list", onlineIds());

    socket.on("typing", ({ to } = {}) => to && emitToUser(to, "typing", { from: id }));
    socket.on("stop_typing", ({ to } = {}) => to && emitToUser(to, "stop_typing", { from: id }));

    socket.on("disconnect", async () => {
      const left = (online.get(id) || 1) - 1;
      if (left <= 0) {
        online.delete(id);
        const lastSeen = new Date();
        await User.updateOne({ _id: id }, { lastSeen }).catch(() => {});
        socket.broadcast.emit("presence", { userId: id, online: false, lastSeen });
      } else online.set(id, left);
    });
  });
  return io;
};

export const closeSocket = () => new Promise((resolve) => (io ? io.close(() => resolve()) : resolve()));
