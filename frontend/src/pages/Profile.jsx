import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Briefcase, GraduationCap, Globe, Link2, MapPin, Pencil, MessageSquare, Mail, Phone, FileText } from "lucide-react";
import { Avatar, EmptyState, ErrorState, PostSkeleton, Skeleton } from "../components/ui";
import ConnectButton from "../components/ConnectButton";
import PostCard from "../components/PostCard";
import { userApi, postApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { fullName, monthYear } from "../utils/format";

const Section = ({ title, action, children }) => (
  <section className="card p-5"><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">{title}</h2>{action}</div>{children}</section>
);

const ProfileSkeleton = () => (
  <div className="mx-auto max-w-3xl space-y-4" aria-hidden>
    <div className="card overflow-hidden"><Skeleton className="h-40 !rounded-none w-full" /><div className="p-5"><Skeleton className="-mt-16 mb-4 h-28 w-28 !rounded-full ring-4 ring-white" /><Skeleton className="h-6 w-56" /><Skeleton className="mt-2 h-4 w-80" /></div></div>
    <PostSkeleton />
  </div>
);

export default function Profile() {
  const { id } = useParams();
  const me = useSelector((s) => s.auth.user);
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: true, error: "", data: null });
  const [posts, setPosts] = useState({ loading: true, items: [] });
  const target = id || me._id;
  const isSelf = target === me._id || target === me.username;

  const load = useCallback(async () => {
    setState({ loading: true, error: "", data: null });
    try {
      const data = await userApi.get(target);
      setState({ loading: false, error: "", data });
      const feed = await postApi.feed({ author: data.user._id, limit: 20 });
      setPosts({ loading: false, items: feed.posts });
    } catch (e) { setState({ loading: false, error: getErrorMessage(e), data: null }); }
  }, [target]);

  useEffect(() => { setPosts({ loading: true, items: [] }); load(); }, [load]);

  if (state.loading) return <ProfileSkeleton />;
  if (state.error) return <div className="card mx-auto max-w-3xl"><ErrorState message={state.error} onRetry={load} /></div>;

  const { user, connectionsCount, connectionStatus, connectionId, online } = state.data;
  const self = isSelf || connectionStatus === "self";
  const links = [["website", Globe], ["linkedin", Link2], ["github", Link2], ["twitter", Link2]].filter(([k]) => user.socialLinks?.[k]);
  const href = (u) => (/^https?:\/\//.test(u) ? u : `https://${u}`);

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="card overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-brand-700 to-brand-500 sm:h-44">{user.coverImage?.url && <img src={user.coverImage.url} alt="Cover" className="h-full w-full object-cover" />}</div>
        <div className="px-5 pb-5">
          <Avatar user={user} size="xl" online={self ? undefined : online} className="-mt-16 rounded-full ring-4 ring-white" />
          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold tracking-tight">{fullName(user)}</h1>
              {user.headline && <p className="mt-0.5 text-[15px]">{user.headline}</p>}
              <p className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">
                {user.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{user.location}</span>}
                <span className="font-medium text-brand-600">{connectionsCount} {connectionsCount === 1 ? "connection" : "connections"}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {self ? <Link to="/profile/edit" className="btn-outline"><Pencil className="h-4 w-4" />Edit profile</Link> : (
                <>
                  <ConnectButton userId={user._id} status={connectionStatus} connectionId={connectionId} onChange={(s, cid) => setState((st) => ({ ...st, data: { ...st.data, connectionStatus: s, connectionId: cid } }))} />
                  <button className="btn-outline" onClick={() => navigate(`/messaging/${user._id}`)}><MessageSquare className="h-4 w-4" />Message</button>
                </>
              )}
            </div>
          </div>
          {self && (user.email || user.phone) && (
            <p className="mt-3 flex flex-wrap gap-x-4 text-sm text-muted">
              {user.email && <span className="inline-flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{user.email}</span>}
              {user.phone && <span className="inline-flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{user.phone}</span>}
            </p>
          )}
          {links.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {links.map(([k, Icon]) => <a key={k} href={href(user.socialLinks[k])} target="_blank" rel="noopener noreferrer" className="btn-ghost !py-1 text-brand-600"><Icon className="h-4 w-4" />{k[0].toUpperCase() + k.slice(1)}</a>)}
            </div>
          )}
        </div>
      </div>

      {user.about ? <Section title="About"><p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{user.about}</p></Section>
        : self && <Section title="About"><p className="text-sm text-muted">Tell people about yourself. <Link to="/profile/edit" className="font-medium text-brand-600 hover:underline">Add an About section</Link></p></Section>}

      <Section title="Experience">
        {user.experience.length === 0 ? <p className="text-sm text-muted">{self ? "Add your work experience from Edit profile." : "No experience added yet."}</p> : (
          <ul className="space-y-5">{user.experience.map((x) => (
            <li key={x._id} className="flex gap-3"><span className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><Briefcase className="h-5 w-5" /></span>
              <div><p className="font-semibold">{x.title}</p><p className="text-sm">{x.company}{x.location && ` · ${x.location}`}</p>
                <p className="text-xs text-muted">{monthYear(x.startDate)}{x.startDate && " – "}{x.current ? "Present" : monthYear(x.endDate)}</p>
                {x.description && <p className="mt-1 whitespace-pre-wrap text-sm">{x.description}</p>}</div></li>))}</ul>
        )}
      </Section>

      <Section title="Education">
        {user.education.length === 0 ? <p className="text-sm text-muted">{self ? "Add your education from Edit profile." : "No education added yet."}</p> : (
          <ul className="space-y-5">{user.education.map((x) => (
            <li key={x._id} className="flex gap-3"><span className="mt-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600"><GraduationCap className="h-5 w-5" /></span>
              <div><p className="font-semibold">{x.school}</p><p className="text-sm">{[x.degree, x.fieldOfStudy].filter(Boolean).join(", ")}</p>{(x.startYear || x.endYear) && <p className="text-xs text-muted">{x.startYear} – {x.endYear || "Present"}</p>}</div></li>))}</ul>
        )}
      </Section>

      <Section title="Skills">
        {user.skills.length === 0 ? <p className="text-sm text-muted">{self ? "Add skills from Edit profile." : "No skills listed yet."}</p> : (
          <ul className="flex flex-wrap gap-2">{user.skills.map((s) => <li key={s} className="rounded-full border border-line bg-canvas px-3 py-1 text-sm font-medium">{s}</li>)}</ul>
        )}
      </Section>

      <section aria-label="Posts" className="space-y-4">
        <h2 className="px-1 text-lg font-semibold">Posts</h2>
        {posts.loading && <PostSkeleton />}
        {!posts.loading && posts.items.length === 0 && <div className="card"><EmptyState icon={FileText} title="No posts yet" text={self ? "Share your first update from the home feed." : `${user.firstName} hasn't posted anything yet.`} /></div>}
        {posts.items.map((p) => <PostCard key={p._id} post={p} onDeleted={(pid) => setPosts((s) => ({ ...s, items: s.items.filter((x) => x._id !== pid) }))} />)}
      </section>
    </div>
  );
}
