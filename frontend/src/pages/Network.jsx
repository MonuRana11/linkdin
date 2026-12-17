import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { UserPlus, Users } from "lucide-react";
import { Avatar, EmptyState, ErrorState, ListSkeleton, UserLink, Spinner } from "../components/ui";
import ConnectButton from "../components/ConnectButton";
import { useAsync } from "../hooks/useAsync";
import { connectionApi, userApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { fullName, timeAgo } from "../utils/format";

const Panel = ({ title, children, action }) => <section className="card p-5"><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{title}</h2>{action}</div>{children}</section>;

function RequestRow({ r, user, children }) {
  return (
    <li className="flex items-center gap-3">
      <Link to={`/profile/${user.username}`}><Avatar user={user} size="md" /></Link>
      <div className="min-w-0 flex-1"><UserLink user={user} className="block truncate font-semibold hover:underline">{fullName(user)}</UserLink><p className="truncate text-sm text-muted">{user.headline || "Member"}</p><p className="text-xs text-muted">{timeAgo(r.createdAt)} ago</p></div>
      <div className="flex gap-2">{children}</div>
    </li>
  );
}

export default function Network() {
  const pending = useAsync(connectionApi.pending, []);
  const sent = useAsync(connectionApi.sent, []);
  const suggestions = useAsync(() => userApi.suggestions(12), []);
  const conns = useAsync(connectionApi.list, []);
  const [busy, setBusy] = useState(null);
  const [status, setStatus] = useState({});

  const act = async (id, fn, msg, list) => {
    setBusy(id);
    try { await fn(id); toast.success(msg); list.setData((d) => ({ requests: d.requests.filter((r) => r._id !== id) })); if (msg.includes("accepted")) conns.reload(); }
    catch (e) { toast.error(getErrorMessage(e)); } finally { setBusy(null); }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="card h-fit p-2">
        <h1 className="px-3 py-2 font-semibold">Manage my network</h1>
        <Link to="/connections" className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-canvas"><span className="flex items-center gap-2"><Users className="h-4 w-4 text-muted" />Connections</span><span className="font-semibold text-muted">{conns.data?.connections.length ?? "–"}</span></Link>
        <div className="flex items-center justify-between rounded-lg px-3 py-2 text-sm"><span className="flex items-center gap-2"><UserPlus className="h-4 w-4 text-muted" />Pending invitations</span><span className="font-semibold text-muted">{pending.data?.requests.length ?? "–"}</span></div>
      </aside>

      <div className="min-w-0 space-y-4">
        <Panel title={`Invitations${pending.data ? ` (${pending.data.requests.length})` : ""}`}>
          {pending.loading && <ListSkeleton rows={2} />}
          {pending.error && <ErrorState message={pending.error} onRetry={pending.reload} />}
          {pending.data?.requests.length === 0 && <p className="text-sm text-muted">No pending invitations.</p>}
          <ul className="space-y-4">{pending.data?.requests.map((r) => (
            <RequestRow key={r._id} r={r} user={r.requester}>
              <button className="btn-ghost" disabled={busy === r._id} onClick={() => act(r._id, connectionApi.reject, "Invitation ignored", pending)}>Ignore</button>
              <button className="btn-outline" disabled={busy === r._id} onClick={() => act(r._id, connectionApi.accept, "Connection accepted", pending)}>{busy === r._id && <Spinner className="h-4 w-4" />}Accept</button>
            </RequestRow>))}</ul>
        </Panel>

        {sent.data?.requests.length > 0 && (
          <Panel title={`Sent invitations (${sent.data.requests.length})`}>
            <ul className="space-y-4">{sent.data.requests.map((r) => (
              <RequestRow key={r._id} r={r} user={r.recipient}>
                <button className="btn-outline" disabled={busy === r._id} onClick={() => act(r._id, connectionApi.cancel, "Request withdrawn", sent)}>Withdraw</button>
              </RequestRow>))}</ul>
          </Panel>
        )}

        <Panel title="People you may know">
          {suggestions.loading && <ListSkeleton rows={3} />}
          {suggestions.error && <ErrorState message={suggestions.error} onRetry={suggestions.reload} />}
          {suggestions.data?.users.length === 0 && <EmptyState icon={Users} title="No suggestions yet" text="When more people join, they'll show up here." />}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {suggestions.data?.users.map((u) => (
              <div key={u._id} className="flex flex-col items-center rounded-xl border border-line p-4 text-center">
                <Link to={`/profile/${u.username}`}><Avatar user={u} size="lg" /></Link>
                <UserLink user={u} className="mt-2 block max-w-full truncate font-semibold hover:underline">{fullName(u)}</UserLink>
                <p className="line-clamp-2 min-h-[2.5rem] text-xs text-muted">{u.headline || "Member"}</p>
                {u.mutualConnections > 0 && <p className="text-xs text-muted">{u.mutualConnections} mutual</p>}
                <div className="mt-3"><ConnectButton userId={u._id} status={status[u._id]?.s || "none"} connectionId={status[u._id]?.id} onChange={(s, id) => { setStatus((m) => ({ ...m, [u._id]: { s, id } })); sent.reload(); }} /></div>
              </div>))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
