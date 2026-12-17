import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { MessageSquare, Search, UserMinus, Users } from "lucide-react";
import { Avatar, ConfirmDialog, EmptyState, ErrorState, ListSkeleton, UserLink } from "../components/ui";
import { useAsync } from "../hooks/useAsync";
import { connectionApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { fullName, monthYear } from "../utils/format";

export default function Connections() {
  const { data, loading, error, reload, setData } = useAsync(connectionApi.list, []);
  const [q, setQ] = useState("");
  const [target, setTarget] = useState(null);
  const [removing, setRemoving] = useState(false);
  const navigate = useNavigate();

  const list = useMemo(() => {
    const items = data?.connections || [];
    const t = q.trim().toLowerCase();
    return t ? items.filter((c) => `${fullName(c.user)} ${c.user.headline}`.toLowerCase().includes(t)) : items;
  }, [data, q]);

  const remove = async () => {
    setRemoving(true);
    try {
      await connectionApi.remove(target.user._id);
      setData((d) => ({ connections: d.connections.filter((c) => c.connectionId !== target.connectionId) }));
      toast.success("Connection removed");
    } catch (e) { toast.error(getErrorMessage(e)); } finally { setRemoving(false); setTarget(null); }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold">{data ? `${data.connections.length} ${data.connections.length === 1 ? "Connection" : "Connections"}` : "Connections"}</h1>
          <div className="relative w-full sm:w-64"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input aria-label="Search connections" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" className="input !pl-9" /></div>
        </div>
        {loading && <ListSkeleton rows={5} />}
        {error && <ErrorState message={error} onRetry={reload} />}
        {data && data.connections.length === 0 && <EmptyState icon={Users} title="No connections yet" text="Grow your network to see updates and opportunities." action={<Link to="/network" className="btn-primary">Find people</Link>} />}
        {data && data.connections.length > 0 && list.length === 0 && <p className="py-6 text-center text-sm text-muted">No connections match "{q}".</p>}
        <ul className="divide-y divide-line">{list.map((c) => (
          <li key={c.connectionId} className="flex items-center gap-3 py-3">
            <Link to={`/profile/${c.user.username}`}><Avatar user={c.user} size="md" online={c.online} /></Link>
            <div className="min-w-0 flex-1"><UserLink user={c.user} className="block truncate font-semibold hover:underline">{fullName(c.user)}</UserLink><p className="truncate text-sm text-muted">{c.user.headline || "Member"}</p><p className="text-xs text-muted">Connected {monthYear(c.since)}</p></div>
            <button className="btn-outline" onClick={() => navigate(`/messaging/${c.user._id}`)}><MessageSquare className="h-4 w-4" /><span className="hidden sm:inline">Message</span></button>
            <button aria-label={`Remove ${fullName(c.user)}`} className="btn-ghost !p-2 hover:!text-danger" onClick={() => setTarget(c)}><UserMinus className="h-4 w-4" /></button>
          </li>))}</ul>
      </div>
      <ConfirmDialog open={!!target} danger loading={removing} title="Remove connection?" message={`${target ? fullName(target.user) : ""} will no longer be in your network. You can send a new request later.`} confirmLabel="Remove" onConfirm={remove} onCancel={() => setTarget(null)} />
    </div>
  );
}
