import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Camera, Plus, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import { Avatar, ConfirmDialog, FieldError, Modal, Spinner } from "../components/ui";
import { pickValidImage } from "../components/ImagePicker";
import { userApi } from "../api/services";
import { setUser } from "../store/authSlice";
import { getErrorMessage, getFieldErrors } from "../api/client";
import { monthYear } from "../utils/format";

const Card = ({ title, children }) => <section className="card p-5"><h2 className="mb-4 text-lg font-semibold">{title}</h2>{children}</section>;

function ExperienceForm({ onDone }) {
  const [f, setF] = useState({ title: "", company: "", location: "", startDate: "", endDate: "", current: false, description: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState({});
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.title.trim()) errs.title = "Title is required";
    if (!f.company.trim()) errs.company = "Company is required";
    if (f.startDate && f.endDate && !f.current && f.endDate < f.startDate) errs.endDate = "End date must be after start date";
    setErr(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const body = { ...f }; Object.keys(body).forEach((k) => body[k] === "" && delete body[k]);
      if (f.current) delete body.endDate;
      const { user } = await userApi.addExperience(body);
      toast.success("Experience added"); onDone(user);
    } catch (e2) { setErr(getFieldErrors(e2)); toast.error(getErrorMessage(e2)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <div><label className="label" htmlFor="xt">Title</label><input id="xt" className="input" value={f.title} onChange={set("title")} /><FieldError message={err.title} /></div>
      <div><label className="label" htmlFor="xc">Company</label><input id="xc" className="input" value={f.company} onChange={set("company")} /><FieldError message={err.company} /></div>
      <div><label className="label" htmlFor="xl">Location</label><input id="xl" className="input" value={f.location} onChange={set("location")} /></div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.current} onChange={set("current")} />I currently work here</label>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="xs">Start date</label><input id="xs" type="date" className="input" value={f.startDate} onChange={set("startDate")} /></div>
        <div><label className="label" htmlFor="xe">End date</label><input id="xe" type="date" className="input" disabled={f.current} value={f.endDate} onChange={set("endDate")} /><FieldError message={err.endDate} /></div>
      </div>
      <div><label className="label" htmlFor="xd">Description</label><textarea id="xd" rows={3} maxLength={1000} className="input" value={f.description} onChange={set("description")} /></div>
      <div className="flex justify-end"><button className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Save</button></div>
    </form>
  );
}

function EducationForm({ onDone }) {
  const [f, setF] = useState({ school: "", degree: "", fieldOfStudy: "", startYear: "", endYear: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState({});
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.school.trim()) errs.school = "School is required";
    if (f.startYear && f.endYear && Number(f.endYear) < Number(f.startYear)) errs.endYear = "End year must be after start year";
    setErr(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const body = { ...f }; Object.keys(body).forEach((k) => body[k] === "" && delete body[k]);
      const { user } = await userApi.addEducation(body);
      toast.success("Education added"); onDone(user);
    } catch (e2) { toast.error(getErrorMessage(e2)); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <div><label className="label" htmlFor="es">School</label><input id="es" className="input" value={f.school} onChange={set("school")} /><FieldError message={err.school} /></div>
      <div><label className="label" htmlFor="ed">Degree</label><input id="ed" className="input" value={f.degree} onChange={set("degree")} /></div>
      <div><label className="label" htmlFor="ef">Field of study</label><input id="ef" className="input" value={f.fieldOfStudy} onChange={set("fieldOfStudy")} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="ey1">Start year</label><input id="ey1" type="number" min="1950" max="2100" className="input" value={f.startYear} onChange={set("startYear")} /></div>
        <div><label className="label" htmlFor="ey2">End year</label><input id="ey2" type="number" min="1950" max="2100" className="input" value={f.endYear} onChange={set("endYear")} /><FieldError message={err.endYear} /></div>
      </div>
      <div className="flex justify-end"><button className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Save</button></div>
    </form>
  );
}

export default function EditProfile() {
  const user = useSelector((s) => s.auth.user);
  const dispatch = useDispatch();
  const update = (u) => dispatch(setUser(u));
  const [form, setForm] = useState({
    firstName: user.firstName, lastName: user.lastName, headline: user.headline || "", about: user.about || "", location: user.location || "", phone: user.phone || "",
    website: user.socialLinks?.website || "", linkedin: user.socialLinks?.linkedin || "", github: user.socialLinks?.github || "", twitter: user.socialLinks?.twitter || "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const [skill, setSkill] = useState("");
  const [modal, setModal] = useState(null); // 'exp' | 'edu'
  const [confirm, setConfirm] = useState(null); // {kind,id,label}
  const avatarRef = useRef(null);
  const coverRef = useRef(null);
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };

  const upload = (kind) => async (e) => {
    const file = pickValidImage(e);
    if (!file) return;
    setUploading(kind);
    try {
      const { user: u } = await (kind === "avatar" ? userApi.uploadAvatar(file) : userApi.uploadCover(file));
      update(u); toast.success(kind === "avatar" ? "Profile picture updated" : "Cover image updated");
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setUploading(""); }
  };
  const removeImg = async (kind) => {
    setUploading(kind);
    try { const { user: u } = await (kind === "avatar" ? userApi.removeAvatar() : userApi.removeCover()); update(u); toast.success("Image removed"); }
    catch (err) { toast.error(getErrorMessage(err)); } finally { setUploading(""); }
  };

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.firstName.trim()) errs.firstName = "First name is required";
    if (!form.lastName.trim()) errs.lastName = "Last name is required";
    if (form.phone && !/^[0-9+()\-\s]{0,25}$/.test(form.phone)) errs.phone = "Enter a valid phone number";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const { website, linkedin, github, twitter, ...rest } = form;
      const { user: u } = await userApi.update({ ...rest, socialLinks: { website, linkedin, github, twitter } });
      update(u); toast.success("Profile saved");
    } catch (err) { setErrors(getFieldErrors(err)); toast.error(getErrorMessage(err)); } finally { setSaving(false); }
  };

  const addSkill = async (e) => {
    e.preventDefault();
    if (!skill.trim()) return;
    try { const { user: u } = await userApi.addSkill(skill.trim()); update(u); setSkill(""); } catch (err) { toast.error(getErrorMessage(err)); }
  };
  const removeSkill = async (s) => { try { const { user: u } = await userApi.removeSkill(s); update(u); } catch (err) { toast.error(getErrorMessage(err)); } };

  const doRemove = async () => {
    try {
      const { user: u } = await (confirm.kind === "exp" ? userApi.removeExperience(confirm.id) : userApi.removeEducation(confirm.id));
      update(u); toast.success("Removed");
    } catch (err) { toast.error(getErrorMessage(err)); } finally { setConfirm(null); }
  };

  const field = (k, label, props = {}) => (
    <div><label className="label" htmlFor={k}>{label}</label><input id={k} className="input" value={form[k]} onChange={set(k)} {...props} /><FieldError message={errors[k]} /></div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-extrabold tracking-tight">Edit profile</h1><Link to="/profile" className="btn-outline">View profile</Link></div>

      <Card title="Photos">
        <div className="relative h-36 overflow-hidden rounded-lg bg-brand-100 sm:h-44">
          {user.coverImage?.url && <img src={user.coverImage.url} alt="Cover" className="h-full w-full object-cover" />}
          <div className="absolute right-3 top-3 flex gap-2">
            <input ref={coverRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={upload("cover")} data-testid="cover-input" />
            <button className="btn bg-white/90 text-ink hover:bg-white" onClick={() => coverRef.current?.click()} disabled={!!uploading}>{uploading === "cover" ? <Spinner className="h-4 w-4" /> : <Camera className="h-4 w-4" />}Change cover</button>
            {user.coverImage?.url && <button className="btn bg-white/90 text-danger hover:bg-white" aria-label="Remove cover image" onClick={() => removeImg("cover")} disabled={!!uploading}><Trash2 className="h-4 w-4" /></button>}
          </div>
        </div>
        <div className="mt-4 flex items-center gap-4">
          <Avatar user={user} size="xl" className="rounded-full" />
          <div className="space-y-2">
            <input ref={avatarRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="hidden" onChange={upload("avatar")} data-testid="avatar-input" />
            <button className="btn-outline" onClick={() => avatarRef.current?.click()} disabled={!!uploading}>{uploading === "avatar" ? <Spinner className="h-4 w-4" /> : <Camera className="h-4 w-4" />}Upload photo</button>
            {user.profilePicture?.url && <button className="btn-ghost block !text-danger" onClick={() => removeImg("avatar")} disabled={!!uploading}>Remove photo</button>}
            <p className="text-xs text-muted">JPEG, PNG, WEBP or GIF · max 5MB</p>
          </div>
        </div>
      </Card>

      <form onSubmit={save} noValidate>
        <Card title="Basic information">
          <div className="grid gap-4 sm:grid-cols-2">{field("firstName", "First name")}{field("lastName", "Last name")}</div>
          <div className="mt-4 space-y-4">
            {field("headline", "Headline", { maxLength: 220, placeholder: "e.g. Full-stack developer at Acme" })}
            <div><label className="label" htmlFor="about">About</label><textarea id="about" rows={5} maxLength={2600} className="input" value={form.about} onChange={set("about")} /></div>
            <div className="grid gap-4 sm:grid-cols-2">{field("location", "Location", { placeholder: "City, Country" })}{field("phone", "Phone", { type: "tel" })}</div>
            <p className="text-sm text-muted">Email: <span className="font-medium text-ink">{user.email}</span> <span className="text-xs">(cannot be changed)</span></p>
            <h3 className="pt-2 text-sm font-semibold">Social links</h3>
            <div className="grid gap-4 sm:grid-cols-2">{field("website", "Website")}{field("linkedin", "LinkedIn")}{field("github", "GitHub")}{field("twitter", "Twitter / X")}</div>
          </div>
          <div className="mt-5 flex justify-end"><button className="btn-primary" disabled={saving}>{saving && <Spinner className="h-4 w-4" />}Save changes</button></div>
        </Card>
      </form>

      <Card title="Skills">
        <form onSubmit={addSkill} className="flex gap-2"><input aria-label="New skill" className="input" value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="Add a skill, e.g. React" maxLength={40} /><button className="btn-primary" disabled={!skill.trim()}><Plus className="h-4 w-4" />Add</button></form>
        <ul className="mt-3 flex flex-wrap gap-2">
          {user.skills.length === 0 && <li className="text-sm text-muted">No skills added yet.</li>}
          {user.skills.map((s) => <li key={s} className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas py-1 pl-3 pr-1.5 text-sm font-medium">{s}<button aria-label={`Remove ${s}`} onClick={() => removeSkill(s)} className="rounded-full p-0.5 hover:bg-black/10"><X className="h-3.5 w-3.5" /></button></li>)}
        </ul>
      </Card>

      <Card title="Experience">
        <ul className="space-y-3">{user.experience.map((x) => (
          <li key={x._id} className="flex items-start justify-between gap-3 rounded-lg border border-line p-3"><div><p className="font-semibold">{x.title}</p><p className="text-sm">{x.company}</p><p className="text-xs text-muted">{monthYear(x.startDate)}{x.startDate && " – "}{x.current ? "Present" : monthYear(x.endDate)}</p></div>
            <button aria-label={`Remove ${x.title}`} className="btn-ghost !p-2 !text-danger" onClick={() => setConfirm({ kind: "exp", id: x._id, label: x.title })}><Trash2 className="h-4 w-4" /></button></li>))}</ul>
        <button className="btn-outline mt-3" onClick={() => setModal("exp")}><Plus className="h-4 w-4" />Add experience</button>
      </Card>

      <Card title="Education">
        <ul className="space-y-3">{user.education.map((x) => (
          <li key={x._id} className="flex items-start justify-between gap-3 rounded-lg border border-line p-3"><div><p className="font-semibold">{x.school}</p><p className="text-sm">{[x.degree, x.fieldOfStudy].filter(Boolean).join(", ")}</p></div>
            <button aria-label={`Remove ${x.school}`} className="btn-ghost !p-2 !text-danger" onClick={() => setConfirm({ kind: "edu", id: x._id, label: x.school })}><Trash2 className="h-4 w-4" /></button></li>))}</ul>
        <button className="btn-outline mt-3" onClick={() => setModal("edu")}><Plus className="h-4 w-4" />Add education</button>
      </Card>

      <Modal open={modal === "exp"} onClose={() => setModal(null)} title="Add experience"><ExperienceForm onDone={(u) => { update(u); setModal(null); }} /></Modal>
      <Modal open={modal === "edu"} onClose={() => setModal(null)} title="Add education"><EducationForm onDone={(u) => { update(u); setModal(null); }} /></Modal>
      <ConfirmDialog open={!!confirm} danger title="Remove entry?" message={`Remove "${confirm?.label}" from your profile?`} confirmLabel="Remove" onConfirm={doRemove} onCancel={() => setConfirm(null)} />
    </div>
  );
}
