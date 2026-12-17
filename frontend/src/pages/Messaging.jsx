import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { ArrowLeft, Check, CheckCheck, MessageSquare, PenSquare, Send } from "lucide-react";
import { Avatar, EmptyState, ErrorState, ListSkeleton, Modal, Skeleton, Spinner } from "../components/ui";
import { connectionApi, messageApi, userApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { connectSocket, getSocket } from "../socket/socket";
import { setMessageCount } from "../store/notificationSlice";
import { clockTime, dateLabel, fullName, timeAgo } from "../utils/format";

function NewChat({ open, onClose, onPick }) {
  const [state, setState] = useState({ loading: true, list: [], error: "" });
  useEffect(() => {
    if (!open) return;
    connectionApi.list().then((d) => setState({ loading: false, list: d.connections, error: "" })).catch((e) => setState({ loading: false, list: [], error: getErrorMessage(e) }));
  }, [open]);
  return (
    <Modal open={open} onClose={onClose} title="New message">
      {state.loading && <ListSkeleton rows={3} />}
      {state.error && <p className="text-sm text-danger">{state.error}</p>}
      {!state.loading && !state.error && state.list.length === 0 && <EmptyState icon={MessageSquare} title="No connections yet" text="Connect with people to start chatting." action={<Link to="/network" onClick={onClose} className="btn-primary">Find people</Link>} />}
      <ul className="-mx-2 max-h-80 overflow-y-auto">{state.list.map((c) => (
        <li key={c.connectionId}><button className="flex w-full items-center gap-3 rounded-lg p-2 text-left hover:bg-canvas" onClick={() => { onPick(c.user._id); onClose(); }}><Avatar user={c.user} size="sm" /><span className="min-w-0"><span className="block truncate font-semibold">{fullName(c.user)}</span><span className="block truncate text-xs text-muted">{c.user.headline}</span></span></button></li>))}</ul>
    </Modal>
  );
}

function Thread({ userId, onActivity }) {
  const me = useSelector((s) => s.auth.user);
  const online = useSelector((s) => s.alerts.online[userId]);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [other, setOther] = useState(null);
  const [messages, setMessages] = useState([]);
  const [state, setState] = useState("loading");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const bottom = useRef(null);
  const typingTimer = useRef(null);
  const lastTypingEmit = useRef(0);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const [u, h] = await Promise.all([userApi.get(userId), messageApi.history(userId, { limit: 100 })]);
      setOther(u.user); setMessages(h.messages); setState("ready");
      messageApi.unreadCount().then((d) => dispatch(setMessageCount(d.count))).catch(() => {});
      onActivity();
    } catch (e) { setState(getErrorMessage(e)); }
  }, [userId, dispatch, onActivity]);

  useEffect(() => { setMessages([]); setOther(null); setTyping(false); load(); }, [load]);
  useEffect(() => { bottom.current?.scrollIntoView?.({ block: "end" }); }, [messages, typing]);

  useEffect(() => {
    const s = connectSocket();
    const add = (m) => setMessages((prev) => (prev.some((x) => x._id === m._id) ? prev : [...prev, m]));
    const onNew = (m) => {
      if (m.sender !== userId) return;
      add(m); setTyping(false);
      messageApi.markRead(userId).then(() => messageApi.unreadCount()).then((d) => dispatch(setMessageCount(d.count))).catch(() => {});
      onActivity();
    };
    const onRead = ({ by }) => { if (by === userId) setMessages((prev) => prev.map((m) => (m.sender === me._id && !m.readAt ? { ...m, readAt: new Date().toISOString() } : m))); };
    const onTyping = ({ from }) => from === userId && setTyping(true);
    const onStop = ({ from }) => from === userId && setTyping(false);
    s.on("message:new", onNew); s.on("message:sent", add); s.on("message:read", onRead); s.on("typing", onTyping); s.on("stop_typing", onStop);
    return () => { s.off("message:new", onNew); s.off("message:sent", add); s.off("message:read", onRead); s.off("typing", onTyping); s.off("stop_typing", onStop); };
  }, [userId, me._id, dispatch, onActivity]);

  const onType = (e) => {
    setText(e.target.value);
    const s = getSocket();
    const now = Date.now();
    if (s && now - lastTypingEmit.current > 1500) { s.emit("typing", { to: userId }); lastTypingEmit.current = now; }
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => { s?.emit("stop_typing", { to: userId }); lastTypingEmit.current = 0; }, 1800);
  };

  const send = async (e) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      const { message } = await messageApi.send(userId, content);
      setMessages((prev) => (prev.some((x) => x._id === message._id) ? prev : [...prev, message]));
      setText(""); clearTimeout(typingTimer.current); getSocket()?.emit("stop_typing", { to: userId }); lastTypingEmit.current = 0;
      onActivity();
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setSending(false); }
  };

  if (state === "loading") return <div className="flex-1 space-y-4 p-5"><Skeleton className="h-12 w-1/2" /><Skeleton className="ml-auto h-10 w-1/3" /><Skeleton className="h-10 w-2/5" /></div>;
  if (state !== "ready") return <ErrorState message={state} onRetry={load} />;

  let lastDay = "";
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line px-4 py-3">
        <button className="btn-ghost !p-2 md:hidden" aria-label="Back to conversations" onClick={() => navigate("/messaging")}><ArrowLeft className="h-5 w-5" /></button>
        <Link to={`/profile/${other.username}`}><Avatar user={other} size="sm" online={!!online} /></Link>
        <div className="min-w-0"><Link to={`/profile/${other.username}`} className="block truncate font-semibold hover:underline">{fullName(other)}</Link>
          <p className="text-xs text-muted">{online ? <span className="text-ok">Online</span> : other.lastSeen ? `Last seen ${timeAgo(other.lastSeen)} ago` : "Offline"}</p></div>
      </header>
      <div className="flex-1 space-y-1 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.length === 0 && <EmptyState icon={MessageSquare} title={`Say hello to ${other.firstName}`} text="Your conversation will appear here." />}
        {messages.map((m) => {
          const mine = m.sender === me._id; const day = dateLabel(m.createdAt); const showDay = day !== lastDay; lastDay = day;
          return (
            <div key={m._id}>
              {showDay && <p className="my-3 text-center text-xs font-medium text-muted">{day}</p>}
              <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 ${mine ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md bg-canvas"}`}>
                  <p className="whitespace-pre-wrap break-words text-sm">{m.content}</p>
                  <p className={`mt-0.5 flex items-center justify-end gap-1 text-[10px] ${mine ? "text-white/75" : "text-muted"}`}>{clockTime(m.createdAt)}
                    {mine && (m.readAt ? <span className="inline-flex items-center gap-0.5" title="Seen"><CheckCheck className="h-3 w-3" />Seen</span> : <Check className="h-3 w-3" aria-label="Sent" />)}</p>
                </div>
              </div>
            </div>);
        })}
        {typing && <p className="px-1 text-xs italic text-muted" role="status">{other.firstName} is typing…</p>}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="flex items-center gap-2 border-t border-line p-3">
        <input value={text} onChange={onType} maxLength={2000} placeholder="Write a message…" aria-label="Message" className="input !rounded-full" autoFocus />
        <button className="btn-primary !p-3" disabled={!text.trim() || sending} aria-label="Send message">{sending ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}</button>
      </form>
    </div>
  );
}

export default function Messaging() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const onlineMap = useSelector((s) => s.alerts.online);
  const [convs, setConvs] = useState({ loading: true, items: [], error: "" });
  const [newChat, setNewChat] = useState(false);

  const loadConvs = useCallback(async () => {
    try { const d = await messageApi.conversations(); setConvs({ loading: false, items: d.conversations, error: "" }); }
    catch (e) { setConvs({ loading: false, items: [], error: getErrorMessage(e) }); }
  }, []);
  useEffect(() => { loadConvs(); }, [loadConvs]);

  useEffect(() => {
    const s = connectSocket();
    const refresh = () => loadConvs();
    s.on("message:new", refresh); s.on("message:sent", refresh);
    return () => { s.off("message:new", refresh); s.off("message:sent", refresh); };
  }, [loadConvs]);

  const items = useMemo(() => convs.items, [convs.items]);

  return (
    <div className="card flex h-[calc(100vh-9.5rem)] min-h-[28rem] overflow-hidden md:h-[calc(100vh-7.5rem)]">
      <aside className={`${userId ? "hidden md:flex" : "flex"} w-full flex-col border-r border-line md:w-80 md:shrink-0`}>
        <div className="flex items-center justify-between border-b border-line px-4 py-3"><h1 className="text-lg font-bold">Messaging</h1><button className="btn-ghost !p-2 text-brand-600" aria-label="New message" onClick={() => setNewChat(true)}><PenSquare className="h-5 w-5" /></button></div>
        <div className="flex-1 overflow-y-auto">
          {convs.loading && <div className="p-4"><ListSkeleton rows={5} /></div>}
          {convs.error && <ErrorState message={convs.error} onRetry={loadConvs} />}
          {!convs.loading && !convs.error && items.length === 0 && <EmptyState icon={MessageSquare} title="No conversations yet" text="Start one with a connection." action={<button className="btn-primary" onClick={() => setNewChat(true)}>New message</button>} />}
          <ul>{items.map((c) => (
            <li key={c._id}>
              <button onClick={() => navigate(`/messaging/${c.user._id}`)} className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-canvas ${userId === c.user._id ? "bg-brand-50" : ""}`}>
                <Avatar user={c.user} size="md" online={onlineMap[c.user._id] ?? c.online} />
                <span className="min-w-0 flex-1"><span className="flex items-baseline justify-between gap-2"><span className={`truncate ${c.unreadCount ? "font-bold" : "font-semibold"}`}>{fullName(c.user)}</span><span className="shrink-0 text-xs text-muted">{timeAgo(c.lastMessageAt)}</span></span>
                  <span className={`block truncate text-sm ${c.unreadCount ? "font-semibold text-ink" : "text-muted"}`}>{c.lastMessage?.sender !== c.user._id && "You: "}{c.lastMessage?.content}</span></span>
                {c.unreadCount > 0 && <span className="grid min-w-5 place-items-center rounded-full bg-brand-600 px-1.5 text-xs font-bold text-white" aria-label={`${c.unreadCount} unread`}>{c.unreadCount}</span>}
              </button>
            </li>))}</ul>
        </div>
      </aside>
      <section className={`${userId ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col`}>
        {userId ? <Thread key={userId} userId={userId} onActivity={loadConvs} /> : <div className="m-auto"><EmptyState icon={MessageSquare} title="Select a conversation" text="Choose a chat on the left or start a new one." /></div>}
      </section>
      <NewChat open={newChat} onClose={() => setNewChat(false)} onPick={(id) => navigate(`/messaging/${id}`)} />
    </div>
  );
}
