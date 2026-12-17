import { useEffect, useRef } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import Navbar from "./Navbar";
import { connectSocket, getSocket } from "../socket/socket";
import { notificationApi, messageApi } from "../api/services";
import { setNotificationCount, bumpNotifications, setMessageCount, bumpMessages, setOnlineList, setPresence } from "../store/notificationSlice";
import { fullName } from "../utils/format";

const LABEL = {
  connection_request: "sent you a connection request",
  connection_accepted: "accepted your connection request",
  like: "liked your post",
  comment: "commented on your post",
  message: "sent you a message",
};

/** Authenticated shell: navbar + realtime socket wiring + unread counters. */
export default function AppLayout() {
  const dispatch = useDispatch();
  const userId = useSelector((s) => s.auth.user?._id);
  const location = useLocation();
  const pathRef = useRef(location.pathname);
  pathRef.current = location.pathname;

  useEffect(() => {
    notificationApi.unreadCount().then((d) => dispatch(setNotificationCount(d.count))).catch(() => {});
    messageApi.unreadCount().then((d) => dispatch(setMessageCount(d.count))).catch(() => {});

    const socket = connectSocket();
    const onNotification = (n) => {
      if (n.type === "message") return; // messages have their own counter + toast
      dispatch(bumpNotifications());
      toast(`${fullName(n.sender)} ${LABEL[n.type] || "sent a notification"}`, { icon: "🔔" });
    };
    const onMessage = (m) => {
      const inThatChat = pathRef.current === `/messaging/${m.sender}`;
      if (!inThatChat) dispatch(bumpMessages());
    };
    socket.on("notification:new", onNotification);
    socket.on("message:new", onMessage);
    socket.on("presence:list", (ids) => dispatch(setOnlineList(ids)));
    socket.on("presence", (p) => dispatch(setPresence(p)));
    return () => {
      const s = getSocket();
      if (!s) return;
      s.off("notification:new", onNotification);
      s.off("message:new", onMessage);
      s.off("presence:list");
      s.off("presence");
    };
  }, [dispatch, userId]);

  return (
    <div className="min-h-screen pb-16 md:pb-0">
      <Navbar />
      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-4 sm:py-6"><Outlet /></main>
    </div>
  );
}
