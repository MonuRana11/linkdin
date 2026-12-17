import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import { Bell, CheckCheck, Trash2, UserPlus, UserCheck, ThumbsUp, MessageCircle, Mail } from "lucide-react";
import { Avatar, EmptyState, ErrorState, ListSkeleton } from "../components/ui";
import { useAsync } from "../hooks/useAsync";
import { notificationApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { setNotificationCount } from "../store/notificationSlice";
import { fullName, timeAgo } from "../utils/format";

const META = {
  connection_request: { icon: UserPlus, text: "sent you a connection request", to: () => "/network" },
  connection_accepted: { icon: UserCheck, text: "accepted your connection request", to: (n) => `/profile/${n.sender.username}` },
  like: { icon: ThumbsUp, text: "liked your post", to: (n) => `/posts/${n.post}` },
  comment: { icon: MessageCircle, text: "commented on your post", to: (n) => `/posts/${n.post}` },
  message: { icon: Mail, text: "sent you a message", to: (n) => `/messaging/${n.sender._id}` },
};

export default function Notifications() {
  const { data, loading, error, reload, setData } = useAsync(() => notificationApi.list({ limit: 50 }), []);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const items = data?.notifications || [];
  const unread = items.filter((n) => !n.read).length;

  const sync = (list) => { setData((d) => ({ ...d, notifications: list })); dispatch(setNotificationCount(list.filter((n) => !n.read).length)); };

  const open = async (n) => {
    if (!n.read) {
      try { await notificationApi.markRead(n._id); sync(items.map((x) => (x._id === n._id ? { ...x, read: true } : x))); } catch { /* navigation still proceeds */ }
    }
    navigate(META[n.type].to(n));
  };
  const markAll = async () => {
    try { await notificationApi.markAllRead(); sync(items.map((x) => ({ ...x, read: true }))); toast.success("All caught up"); } catch (e) { toast.error(getErrorMessage(e)); }
  };
  const remove = async (n) => {
    try { await notificationApi.remove(n._id); sync(items.filter((x) => x._id !== n._id)); } catch (e) { toast.error(getErrorMessage(e)); }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h1 className="text-xl font-bold">Notifications {unread > 0 && <span className="ml-1 rounded-full bg-brand-600 px-2 py-0.5 align-middle text-xs text-white">{unread} new</span>}</h1>
          <button className="btn-ghost !text-brand-600" onClick={markAll} disabled={unread === 0}><CheckCheck className="h-4 w-4" />Mark all read</button>
        </div>
        {loading && <div className="p-5"><ListSkeleton rows={5} /></div>}
        {error && <ErrorState message={error} onRetry={reload} />}
        {data && items.length === 0 && <EmptyState icon={Bell} title="You're all caught up" text="Likes, comments, connection requests and messages will show up here." />}
        <ul className="divide-y divide-line">{items.map((n) => {
          const m = META[n.type]; const Icon = m.icon;
          return (
            <li key={n._id} className={`group flex items-center gap-3 px-5 py-3.5 ${n.read ? "" : "bg-brand-50"}`}>
              <button onClick={() => open(n)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="relative"><Avatar user={n.sender} size="md" /><span className="absolute -bottom-1 -right-1 grid h-5 w-5 place-items-center rounded-full bg-brand-600 text-white ring-2 ring-white"><Icon className="h-3 w-3" /></span></span>
                <span className="min-w-0"><span className="block text-sm"><span className="font-semibold">{fullName(n.sender)}</span> {m.text}</span><span className="text-xs text-muted">{timeAgo(n.createdAt)}</span></span>
              </button>
              {!n.read && <span className="h-2.5 w-2.5 rounded-full bg-brand-600" aria-label="Unread" />}
              <button aria-label="Delete notification" onClick={() => remove(n)} className="rounded-full p-2 text-muted opacity-60 hover:bg-black/5 hover:text-danger group-hover:opacity-100"><Trash2 className="h-4 w-4" /></button>
            </li>);
        })}</ul>
      </div>
    </div>
  );
}
