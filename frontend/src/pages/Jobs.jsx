import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useSelector } from "react-redux";
import { Briefcase, MapPin, Plus, Search } from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "../components/ui";
import { jobApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { JOB_TYPE_LABEL, timeAgo } from "../utils/format";

export const JobCard = ({ job, extra }) => (
  <li>
    <Link to={`/jobs/${job._id}`} className="flex gap-3 rounded-xl p-3 hover:bg-canvas">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-brand-50 font-bold text-brand-700">{job.company?.name?.[0]?.toUpperCase() || "?"}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-brand-700">{job.title}</span>
        <span className="block truncate text-sm">{job.company?.name}</span>
        <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted"><span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{job.location}</span><span>{JOB_TYPE_LABEL[job.type]}</span><span>{timeAgo(job.createdAt)} ago</span></span>
        {extra}
      </span>
    </Link>
  </li>
);

const TABS = [["browse", "Browse"], ["applied", "Applied"], ["posted", "My listings"]];

export default function Jobs() {
  const user = useSelector((s) => s.auth.user);
  const isRecruiter = user.role === "recruiter";
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "browse";
  const [filters, setFilters] = useState({ q: params.get("q") || "", location: params.get("location") || "", type: params.get("type") || "" });
  const [state, setState] = useState({ loading: true, error: "", items: [], pagination: null });

  const load = useCallback(async (page = 1) => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      if (tab === "applied") {
        const d = await jobApi.myApplications();
        setState({ loading: false, error: "", items: d.applications, pagination: null });
      } else if (tab === "posted") {
        const d = await jobApi.myPosted();
        setState({ loading: false, error: "", items: d.jobs, pagination: null });
      } else {
        const query = { page, limit: 10, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)) };
        const d = await jobApi.list(query);
        setState({ loading: false, error: "", items: d.jobs, pagination: d.pagination });
      }
    } catch (e) { setState({ loading: false, error: getErrorMessage(e), items: [], pagination: null }); }
  }, [tab, filters]);

  useEffect(() => { load(1); }, [load]);

  const applyFilters = (e) => {
    e.preventDefault();
    const next = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && next.set(k, v));
    setParams(next);
    load(1);
  };
  const setTab = (t) => setParams(t === "browse" ? {} : { tab: t });

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold tracking-tight">Jobs</h1>
          {isRecruiter && <Link to="/jobs/new" className="btn-primary"><Plus className="h-4 w-4" />Post a job</Link>}
        </div>
        <div role="tablist" className="mt-4 flex gap-1 border-b border-line">
          {TABS.filter(([k]) => k !== "posted" || isRecruiter).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${tab === k ? "border-brand-600 text-brand-600" : "border-transparent text-muted hover:text-ink"}`}>{label}</button>
          ))}
        </div>
        {tab === "browse" && (
          <form onSubmit={applyFilters} className="mt-4 grid gap-3 sm:grid-cols-[1fr_12rem_11rem_auto]" role="search" aria-label="Job search">
            <div className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input aria-label="Job title or keyword" className="input !pl-9" placeholder="Title or keyword" value={filters.q} onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))} /></div>
            <div className="relative"><MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input aria-label="Location" className="input !pl-9" placeholder="Location" value={filters.location} onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))} /></div>
            <select aria-label="Job type" className="input" value={filters.type} onChange={(e) => setFilters((f) => ({ ...f, type: e.target.value }))}>
              <option value="">All job types</option>{Object.entries(JOB_TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <button className="btn-primary">Search</button>
          </form>
        )}
      </div>

      <div className="card p-2">
        {state.loading && <div className="space-y-4 p-4" aria-hidden>{[1, 2, 3, 4].map((i) => <div key={i} className="flex gap-3"><Skeleton className="h-12 w-12" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-1/3" /></div></div>)}</div>}
        {state.error && <ErrorState message={state.error} onRetry={() => load(1)} />}
        {!state.loading && !state.error && state.items.length === 0 && (
          <EmptyState icon={Briefcase} title={tab === "applied" ? "No applications yet" : tab === "posted" ? "You haven't posted any jobs" : "No jobs match your search"}
            text={tab === "browse" ? "Try different keywords, or clear your filters." : undefined}
            action={tab === "posted" ? <Link to="/jobs/new" className="btn-primary">Post a job</Link> : tab === "applied" ? <button className="btn-primary" onClick={() => setTab("browse")}>Browse jobs</button> : undefined} />
        )}
        {!state.loading && (
          <ul>{state.items.map((it) => tab === "applied"
            ? <JobCard key={it._id} job={it.job} extra={<span className="mt-1 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold capitalize text-brand-700">{it.status}</span>} />
            : <JobCard key={it._id} job={it} extra={tab === "posted" ? <span className="mt-1 block text-xs font-semibold text-brand-700">{it.applicantsCount} {it.applicantsCount === 1 ? "applicant" : "applicants"}{!it.active && " · Closed"}</span> : undefined} />)}</ul>
        )}
        {tab === "browse" && state.pagination && state.pagination.pages > 1 && (
          <div className="flex items-center justify-between border-t border-line p-3">
            <button className="btn-ghost" disabled={state.pagination.page <= 1} onClick={() => load(state.pagination.page - 1)}>Previous</button>
            <span className="text-sm text-muted">Page {state.pagination.page} of {state.pagination.pages}</span>
            <button className="btn-ghost" disabled={!state.pagination.hasMore} onClick={() => load(state.pagination.page + 1)}>Next</button>
          </div>
        )}
      </div>
    </div>
  );
}
