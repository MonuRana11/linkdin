import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import AuthLayout from "./AuthLayout";
import { FieldError, Spinner } from "../components/ui";
import { register } from "../store/authSlice";
import { getErrorMessage, getFieldErrors } from "../api/client";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export const validateRegister = (f) => {
  const e = {};
  if (!f.firstName.trim()) e.firstName = "First name is required";
  if (!f.lastName.trim()) e.lastName = "Last name is required";
  if (!EMAIL_RE.test(f.email.trim())) e.email = "Enter a valid email address";
  if (f.password.length < 8) e.password = "Password must be at least 8 characters";
  else if (f.password !== f.confirm) e.confirm = "Passwords do not match";
  return e;
};

export default function Register() {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", confirm: "", role: "user" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined, form: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validateRegister(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const { confirm, ...body } = form;
    const res = await dispatch(register({ ...body, email: body.email.trim() }));
    setBusy(false);
    if (register.fulfilled.match(res)) {
      toast.success("Account created. Welcome to Linkd!");
      navigate("/profile/edit", { replace: true });
    } else setErrors({ ...getFieldErrors(res.payload), form: getErrorMessage(res.payload) });
  };

  const text = (id, label, type = "text", auto) => (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} type={type} autoComplete={auto} value={form[id]} onChange={set(id)} className="input" aria-invalid={!!errors[id]} />
      <FieldError message={errors[id]} />
    </div>
  );

  return (
    <AuthLayout title="Join Linkd" subtitle="Make the most of your professional life." footer={<>Already on Linkd? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Sign in</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {errors.form && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-danger">{errors.form}</div>}
        <div className="grid gap-4 sm:grid-cols-2">{text("firstName", "First name", "text", "given-name")}{text("lastName", "Last name", "text", "family-name")}</div>
        {text("email", "Email", "email", "email")}
        {text("password", "Password (8+ characters)", "password", "new-password")}
        {text("confirm", "Confirm password", "password", "new-password")}
        <fieldset>
          <legend className="label">I am joining as</legend>
          <div className="grid grid-cols-2 gap-3">
            {[["user", "Professional", "Network and find jobs"], ["recruiter", "Recruiter", "Post jobs and hire"]].map(([v, t, d]) => (
              <label key={v} className={`cursor-pointer rounded-lg border p-3 text-sm transition ${form.role === v ? "border-brand-600 bg-brand-50" : "border-line hover:border-brand-200"}`}>
                <input type="radio" name="role" value={v} checked={form.role === v} onChange={set("role")} className="sr-only" />
                <span className="block font-semibold">{t}</span><span className="text-xs text-muted">{d}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn-primary w-full !py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Agree & join</button>
      </form>
    </AuthLayout>
  );
}
