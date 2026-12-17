import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Building2, Search } from "lucide-react";
import { Avatar, EmptyState, ErrorState, ListSkeleton, UserLink } from "../components/ui";
import PostCard from "../components/PostCard";
import { JobCard } from "./Jobs";
import { searchApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { JOB_TYPE_LABEL, fullName } from "../utils/format";

const TABS = [["all", "All"], ["users", "People"], ["jobs", "Jobs"], ["posts", "Posts"], ["companies", "Companies"]];

export default function SearchResults() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const type = params.get("type") || "all";
  const page = Number(params.get("page")) || 1;
  const location = params.get("location") || "";
  const jobType = params.get("jobType") || "";
  const [state, setState] = useState({ loading: true, error: "", data: null });

  const update = (patch) => {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in patch)) next.delete("page");
    setParams(next);
  };

  const run = async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const data = await searchApi.search({ q, type, page, location: location || undefined, jobType: jobType || undefined, limit: type === "all" ? 5 : 10 });
      setState({ loading: false, error: "", data });
    } catch (e) { setState({ loading: false, error: getErrorMessage(e), data: null }); }
  };
  useEffect(() => { run(); /* eslint-disable-next-line */ }, [q, type, page, location, jobType]);

  const d = state.data;
  const totals = d?.totals || {};
  const empty = d && Object.values(totals).every((n) => n === 0);

  const Block = ({ title, count, k, children }) => (count > 0 || type === k) && (
    <section className="card p-4"><div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">{title} <span className="text-sm font-normal text-muted">({count})</span></h2>{type === "all" && count > 5 && <button className="text-sm font-semibold text-brand-600 hover:underline" onClick={() => update({ type: k })}>See all</button>}</div>{children}</section>
  );

  return (
    <div className="grid gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="card h-fit space-y-4 p-4">
        <div><h2 className="mb-2 text-sm font-semibold">Search in</h2>
          <div className="flex flex-wrap gap-2 lg:flex-col">{TABS.map(([k, l]) => <button key={k} onClick={() => update({ type: k === "all" ? "" : k })} aria-pressed={type === k} className={`rounded-full px-3 py-1.5 text-left text-sm font-medium ${type === k ? "bg-brand-600 text-white" : "bg-canvas hover:bg-brand-50"}`}>{l}{k !== "all" && d ? ` (${totals[k] ?? 0})` : ""}</button>)}</div></div>
        <div><label className="label" htmlFor="f-loc">Location</label><input id="f-loc" className="input" defaultValue={location} key={location} onKeyDown={(e) => e.key === "Enter" && update({ location: e.currentTarget.value.trim() })} onBlur={(e) => e.target.value.trim() !== location && update({ location: e.target.value.trim() })} placeholder="e.g. Delhi" /></div>
        {(type === "jobs" || type === "all") && <div><label className="label" htmlFor="f-type">Job type</label><select id="f-type" className="input" value={jobType} onChange={(e) => update({ jobType: e.target.value })}><option value="">Any</option>{Object.entries(JOB_TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>}
      </aside>

      <div className="min-w-0 space-y-4">
        <h1 className="text-lg font-semibold">{q ? <>Results for “{q}”</> : "Search"}</h1>
        {state.loading && <div className="card p-5"><ListSkeleton rows={5} /></div>}
        {state.error && <div className="card"><ErrorState message={state.error} onRetry={run} /></div>}
        {!q && !state.loading && <div className="card"><EmptyState icon={Search} title="Search Linkd" text="Type a name, skill, job title, company or keyword in the search bar." /></div>}
        {empty && q && <div className="card"><EmptyState icon={Search} title={`No results for “${q}”`} text="Check the spelling, try a more general term, or remove filters." /></div>}

        {d && (type === "all" || type === "users") && (
          <Block title="People" count={totals.users} k="users"><ul className="divide-y divide-line">{d.results.users.map((u) => (
            <li key={u._id} className="flex items-center gap-3 py-3"><Link to={`/profile/${u.username}`}><Avatar user={u} size="md" /></Link><div className="min-w-0"><UserLink user={u} className="block truncate font-semibold hover:underline">{fullName(u)}</UserLink><p className="truncate text-sm text-muted">{u.headline || "Member"}{u.location && ` · ${u.location}`}</p></div></li>))}</ul></Block>
        )}
        {d && (type === "all" || type === "jobs") && <Block title="Jobs" count={totals.jobs} k="jobs"><ul>{d.results.jobs.map((j) => <JobCard key={j._id} job={j} />)}</ul></Block>}
        {d && (type === "all" || type === "companies") && (
          <Block title="Companies" count={totals.companies} k="companies"><ul className="divide-y divide-line">{d.results.companies.map((c) => (
            <li key={c._id}><Link to={`/jobs?q=${encodeURIComponent(c.name)}`} className="flex items-center gap-3 py-3 hover:bg-canvas"><span className="grid h-12 w-12 place-items-center rounded-lg bg-brand-50 text-brand-700"><Building2 className="h-5 w-5" /></span><div><p className="font-semibold">{c.name}</p><p className="text-sm text-muted">{c.industry || "Company"}{c.location && ` · ${c.location}`}</p></div></Link></li>))}</ul></Block>
        )}
        {d && (type === "all" || type === "posts") && totals.posts > 0 && (
          <section className="space-y-4"><h2 className="px-1 font-semibold">Posts <span className="text-sm font-normal text-muted">({totals.posts})</span>{type === "all" && totals.posts > 5 && <button className="ml-3 text-sm font-semibold text-brand-600 hover:underline" onClick={() => update({ type: "posts" })}>See all</button>}</h2>
            {d.results.posts.map((p) => <PostCard key={p._id} post={p} />)}</section>
        )}

        {d?.pagination && d.pagination.pages > 1 && (
          <div className="card flex items-center justify-between p-3">
            <button className="btn-ghost" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</button>
            <span className="text-sm text-muted">Page {d.pagination.page} of {d.pagination.pages}</span>
            <button className="btn-ghost" disabled={!d.pagination.hasMore} onClick={() => update({ page: String(page + 1) })}>Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
