import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import { FieldError, Spinner } from "../components/ui";
import { jobApi } from "../api/services";
import { getErrorMessage, getFieldErrors } from "../api/client";
import { JOB_TYPE_LABEL } from "../utils/format";

export const validateJob = (f) => {
  const e = {};
  if (f.title.trim().length < 2) e.title = "Job title is required";
  if (f.companyName.trim().length < 2) e.companyName = "Company name is required";
  if (f.location.trim().length < 2) e.location = "Location is required";
  if (!f.type) e.type = "Select a job type";
  if (f.description.trim().length < 10) e.description = "Describe the role (at least 10 characters)";
  return e;
};

export default function CreateJob() {
  const navigate = useNavigate();
  const [f, setF] = useState({ title: "", companyName: "", location: "", type: "full-time", salary: "", description: "", requirements: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateJob(f);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const requirements = f.requirements.split("\n").map((r) => r.trim()).filter(Boolean);
      const body = { ...f, requirements };
      if (!body.salary.trim()) delete body.salary;
      const { job } = await jobApi.create(body);
      toast.success("Job posted");
      navigate(`/jobs/${job._id}`);
    } catch (err) { setErrors(getFieldErrors(err)); toast.error(getErrorMessage(err)); } finally { setBusy(false); }
  };

  const text = (k, label, props = {}) => (
    <div><label htmlFor={k} className="label">{label}</label><input id={k} className="input" value={f[k]} onChange={set(k)} {...props} /><FieldError message={errors[k]} /></div>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/jobs" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline"><ArrowLeft className="h-4 w-4" />Back to jobs</Link>
      <form onSubmit={submit} noValidate className="card space-y-4 p-6">
        <h1 className="text-2xl font-extrabold tracking-tight">Post a job</h1>
        {text("title", "Job title", { placeholder: "e.g. Senior Backend Engineer" })}
        {text("companyName", "Company")}
        <div className="grid gap-4 sm:grid-cols-2">
          {text("location", "Location", { placeholder: "City or Remote" })}
          <div><label htmlFor="type" className="label">Job type</label><select id="type" className="input" value={f.type} onChange={set("type")}>{Object.entries(JOB_TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><FieldError message={errors.type} /></div>
        </div>
        {text("salary", "Salary (optional)", { placeholder: "e.g. ₹18–24 LPA" })}
        <div><label htmlFor="description" className="label">Description</label><textarea id="description" rows={7} maxLength={5000} className="input" value={f.description} onChange={set("description")} /><FieldError message={errors.description} /></div>
        <div><label htmlFor="requirements" className="label">Requirements (one per line)</label><textarea id="requirements" rows={4} className="input" value={f.requirements} onChange={set("requirements")} /></div>
        <div className="flex justify-end gap-2"><Link to="/jobs" className="btn-ghost">Cancel</Link><button className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Publish job</button></div>
      </form>
    </div>
  );
}
