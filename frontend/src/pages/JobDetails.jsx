import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { ArrowLeft, Building2, CheckCircle2, DollarSign, MapPin, Trash2, Users } from "lucide-react";
import { Avatar, ConfirmDialog, ErrorState, Modal, Skeleton, Spinner } from "../components/ui";
import { useAsync } from "../hooks/useAsync";
import { jobApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { JOB_TYPE_LABEL, fullName, timeAgo } from "../utils/format";

const STATUSES = ["submitted", "reviewing", "shortlisted", "rejected"];

function Applicants({ jobId }) {
  const { data, loading, error, reload, setData } = useAsync(() => jobApi.applicants(jobId), [jobId]);
  const change = async (a, status) => {
    try { await jobApi.setStatus(a._id, status); setData((d) => ({ applications: d.applications.map((x) => (x._id === a._id ? { ...x, status } : x)) })); toast.success("Status updated"); }
    catch (e) { toast.error(getErrorMessage(e)); }
  };
  return (
    <section className="card p-5">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Users className="h-5 w-5" />Applicants {data && `(${data.applications.length})`}</h2>
      {loading && <Skeleton className="h-16 w-full" />}
      {error && <ErrorState message={error} onRetry={reload} />}
      {data?.applications.length === 0 && <p className="text-sm text-muted">No applications yet.</p>}
      <ul className="divide-y divide-line">{data?.applications.map((a) => (
        <li key={a._id} className="py-3">
          <div className="flex items-center gap-3">
            <Link to={`/profile/${a.applicant.username}`}><Avatar user={a.applicant} size="md" /></Link>
            <div className="min-w-0 flex-1"><Link to={`/profile/${a.applicant.username}`} className="font-semibold hover:underline">{fullName(a.applicant)}</Link><p className="truncate text-sm text-muted">{a.applicant.headline || a.applicant.email}</p><p className="text-xs text-muted">Applied {timeAgo(a.createdAt)} ago</p></div>
            <select aria-label={`Status for ${fullName(a.applicant)}`} className="input !w-auto" value={a.status} onChange={(e) => change(a, e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select>
          </div>
          {a.coverLetter && <p className="mt-2 whitespace-pre-wrap rounded-lg bg-canvas p-3 text-sm">{a.coverLetter}</p>}
        </li>))}</ul>
    </section>
  );
}

export default function JobDetails() {
  const { id } = useParams();
  const me = useSelector((s) => s.auth.user);
  const navigate = useNavigate();
  const { data, loading, error, reload, setData } = useAsync(() => jobApi.get(id), [id]);
  const [applyOpen, setApplyOpen] = useState(false);
  const [letter, setLetter] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);

  if (loading) return <div className="mx-auto max-w-3xl space-y-3"><Skeleton className="h-44 w-full" /><Skeleton className="h-64 w-full" /></div>;
  if (error) return <div className="card mx-auto max-w-3xl"><ErrorState message={error} onRetry={reload} /></div>;
  const { job, hasApplied } = data;
  const owner = job.postedBy._id === me._id;

  const apply = async () => {
    setBusy(true);
    try { await jobApi.apply(job._id, letter.trim()); toast.success("Application submitted"); setData((d) => ({ ...d, hasApplied: true })); setApplyOpen(false); }
    catch (e) { toast.error(getErrorMessage(e)); if (e?.response?.status === 409) { setData((d) => ({ ...d, hasApplied: true })); setApplyOpen(false); } } finally { setBusy(false); }
  };
  const toggleActive = async () => {
    try { await jobApi.update(job._id, { active: !job.active }); toast.success(job.active ? "Listing closed" : "Listing reopened"); reload(); } catch (e) { toast.error(getErrorMessage(e)); }
  };
  const remove = async () => {
    setBusy(true);
    try { await jobApi.remove(job._id); toast.success("Job deleted"); navigate("/jobs?tab=posted", { replace: true }); } catch (e) { toast.error(getErrorMessage(e)); setBusy(false); setConfirmDel(false); }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link to="/jobs" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"><ArrowLeft className="h-4 w-4" />All jobs</Link>
      <article className="card p-6">
        <div className="flex gap-4">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-brand-50 text-xl font-bold text-brand-700">{job.company?.name?.[0]?.toUpperCase()}</span>
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight">{job.title}</h1>
            <p className="mt-0.5 flex items-center gap-1 text-[15px]"><Building2 className="h-4 w-4 text-muted" />{job.company?.name}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted"><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{job.location}</span><span>{JOB_TYPE_LABEL[job.type]}</span>{job.salary && <span className="inline-flex items-center gap-1"><DollarSign className="h-3.5 w-3.5" />{job.salary}</span>}<span>Posted {timeAgo(job.createdAt)} ago</span></p>
          </div>
        </div>
        {!job.active && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">This listing is closed and is not accepting applications.</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          {owner ? (
            <><button className="btn-outline" onClick={toggleActive}>{job.active ? "Close listing" : "Reopen listing"}</button><button className="btn-ghost !text-danger" onClick={() => setConfirmDel(true)}><Trash2 className="h-4 w-4" />Delete</button></>
          ) : hasApplied ? (
            <span className="btn-ghost cursor-default !bg-green-50 !text-ok"><CheckCircle2 className="h-4 w-4" />Applied</span>
          ) : (
            <button className="btn-primary" onClick={() => setApplyOpen(true)} disabled={!job.active}>Apply now</button>
          )}
        </div>
        <h2 className="mt-7 text-lg font-semibold">About the job</h2>
        <p className="mt-2 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{job.description}</p>
        {job.requirements?.length > 0 && (<><h2 className="mt-6 text-lg font-semibold">Requirements</h2><ul className="mt-2 list-disc space-y-1 pl-5 text-[15px]">{job.requirements.map((r) => <li key={r}>{r}</li>)}</ul></>)}
        <div className="mt-7 flex items-center gap-3 border-t border-line pt-4 text-sm"><span className="text-muted">Posted by</span><Link to={`/profile/${job.postedBy.username}`} className="flex items-center gap-2 font-semibold hover:underline"><Avatar user={job.postedBy} size="xs" />{fullName(job.postedBy)}</Link></div>
      </article>
      {owner && <Applicants jobId={job._id} />}

      <Modal open={applyOpen} onClose={() => setApplyOpen(false)} title={`Apply to ${job.company?.name}`}>
        <label htmlFor="cl" className="label">Cover letter (optional)</label>
        <textarea id="cl" rows={6} maxLength={3000} className="input" value={letter} onChange={(e) => setLetter(e.target.value)} placeholder="Tell the recruiter why you're a great fit…" />
        <div className="mt-4 flex justify-end gap-2"><button className="btn-ghost" onClick={() => setApplyOpen(false)}>Cancel</button><button className="btn-primary" onClick={apply} disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Submit application</button></div>
      </Modal>
      <ConfirmDialog open={confirmDel} danger loading={busy} title="Delete this job?" message="The listing and all of its applications will be permanently removed." confirmLabel="Delete" onConfirm={remove} onCancel={() => setConfirmDel(false)} />
    </div>
  );
}
