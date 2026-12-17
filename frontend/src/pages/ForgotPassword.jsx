import { useState } from "react";
import { Link } from "react-router-dom";
import { MailCheck } from "lucide-react";
import AuthLayout from "./AuthLayout";
import { FieldError, Spinner } from "../components/ui";
import { authApi } from "../api/services";
import { getErrorMessage } from "../api/client";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Enter a valid email address");
    setBusy(true); setError("");
    try { await authApi.forgot(email.trim()); setSent(true); } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Forgot password?" subtitle="We'll email you a link to reset it." footer={<Link to="/login" className="font-semibold text-brand-600 hover:underline">Back to sign in</Link>}>
      {sent ? (
        <div role="status" className="rounded-xl bg-brand-50 p-5 text-center"><MailCheck className="mx-auto h-9 w-9 text-brand-600" /><p className="mt-2 font-semibold">Check your inbox</p><p className="mt-1 text-sm text-muted">If an account exists for {email}, a reset link is on its way. It expires in 30 minutes.</p></div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div><label htmlFor="email" className="label">Email</label><input id="email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} className="input" /><FieldError message={error} /></div>
          <button className="btn-primary w-full !py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Send reset link</button>
        </form>
      )}
    </AuthLayout>
  );
}
