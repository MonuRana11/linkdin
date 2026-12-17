import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Bookmark, Briefcase, Users } from "lucide-react";
import { Avatar, ListSkeleton, UserLink } from "./ui";
import ConnectButton from "./ConnectButton";
import { fullName } from "../utils/format";
import { useAsync } from "../hooks/useAsync";
import { userApi } from "../api/services";
import { useState } from "react";

export function ProfileSummaryCard() {
  const user = useSelector((s) => s.auth.user);
  return (
    <div className="card overflow-hidden">
      <div className="h-16 bg-brand-200">{user.coverImage?.url && <img src={user.coverImage.url} alt="" className="h-full w-full object-cover" />}</div>
      <div className="-mt-8 px-4 pb-4 text-center">
        <Link to="/profile"><Avatar user={user} size="lg" className="rounded-full ring-4 ring-white" /></Link>
        <Link to="/profile" className="mt-2 block font-semibold hover:underline">{fullName(user)}</Link>
        <p className="text-sm text-muted">{user.headline || "Add a headline to stand out"}</p>
        {user.location && <p className="mt-1 text-xs text-muted">{user.location}</p>}
      </div>
      <nav className="border-t border-line p-2 text-sm" aria-label="Shortcuts">
        <Link to="/network" className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-canvas"><Users className="h-4 w-4 text-muted" />My network</Link>
        <Link to="/jobs" className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-canvas"><Briefcase className="h-4 w-4 text-muted" />Jobs</Link>
        <Link to="/profile/edit" className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-canvas"><Bookmark className="h-4 w-4 text-muted" />Edit profile</Link>
      </nav>
    </div>
  );
}

export function SuggestionsCard({ limit = 5 }) {
  const { data, loading, error } = useAsync(() => userApi.suggestions(limit), [limit]);
  const [status, setStatus] = useState({});
  return (
    <div className="card p-4">
      <h2 className="mb-3 font-semibold">People you may know</h2>
      {loading && <ListSkeleton rows={3} />}
      {error && <p className="text-sm text-danger">{error}</p>}
      {data && data.users.length === 0 && <p className="text-sm text-muted">No suggestions right now. Check back soon.</p>}
      <ul className="space-y-4">
        {data?.users.map((u) => (
          <li key={u._id} className="flex gap-3">
            <Link to={`/profile/${u.username}`}><Avatar user={u} size="md" /></Link>
            <div className="min-w-0 flex-1">
              <UserLink user={u} className="block truncate font-semibold hover:underline">{fullName(u)}</UserLink>
              <p className="truncate text-xs text-muted">{u.headline || "Member"}</p>
              {u.mutualConnections > 0 && <p className="text-xs text-muted">{u.mutualConnections} mutual {u.mutualConnections === 1 ? "connection" : "connections"}</p>}
              <div className="mt-2"><ConnectButton userId={u._id} status={status[u._id]?.s || "none"} connectionId={status[u._id]?.id} size="!py-1" onChange={(s, id) => setStatus((m) => ({ ...m, [u._id]: { s, id } }))} /></div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
