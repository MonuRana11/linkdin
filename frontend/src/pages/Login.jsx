import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import AuthLayout from "./AuthLayout";
import { FieldError, Spinner } from "../components/ui";
import { login } from "../store/authSlice";
import { getErrorMessage, getFieldErrors } from "../api/client";

const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined, form: undefined })); };

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!EMAIL_RE.test(form.email.trim())) errs.email = "Enter a valid email address";
    if (!form.password) errs.password = "Enter your password";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    const res = await dispatch(login({ email: form.email.trim(), password: form.password }));
    setBusy(false);
    if (login.fulfilled.match(res)) {
      toast.success(`Welcome back, ${res.payload.firstName}!`);
      navigate(location.state?.from || "/", { replace: true });
    } else {
      setErrors({ ...getFieldErrors(res.payload), form: getErrorMessage(res.payload) });
    }
  };

  return (
    <AuthLayout title="Sign in" subtitle="Welcome back. Pick up where you left off." footer={<>New to Linkd? <Link to="/register" className="font-semibold text-brand-600 hover:underline">Join now</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {errors.form && <div role="alert" className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-danger">{errors.form}</div>}
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} className="input" placeholder="you@example.com" aria-invalid={!!errors.email} />
          <FieldError message={errors.email} />
        </div>
        <div>
          <div className="flex items-center justify-between"><label htmlFor="password" className="label">Password</label><Link to="/forgot-password" className="mb-1 text-sm font-medium text-brand-600 hover:underline">Forgot password?</Link></div>
          <input id="password" type="password" autoComplete="current-password" value={form.password} onChange={set("password")} className="input" aria-invalid={!!errors.password} />
          <FieldError message={errors.password} />
        </div>
        <button type="submit" className="btn-primary w-full !py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Sign in</button>
      </form>
    </AuthLayout>
  );
}
