import { io } from "socket.io-client";

let socket = null;

export const connectSocket = () => {
  if (socket) return socket;
  const url = import.meta.env.VITE_SOCKET_URL || undefined; // same origin (proxied) in dev
  socket = io(url, { withCredentials: true, transports: ["websocket", "polling"] });
  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
