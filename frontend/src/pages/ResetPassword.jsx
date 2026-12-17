import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";
import AuthLayout from "./AuthLayout";
import { FieldError, Spinner } from "../components/ui";
import { authApi } from "../api/services";
import { setUser } from "../store/authSlice";
import { getErrorMessage } from "../api/client";

export default function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setError("Password must be at least 8 characters");
    if (password !== confirm) return setError("Passwords do not match");
    setBusy(true); setError("");
    try {
      const { user } = await authApi.reset(token, password);
      dispatch(setUser(user));
      toast.success("Password updated");
      navigate("/", { replace: true });
    } catch (err) { setError(getErrorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <AuthLayout title="Choose a new password" footer={<Link to="/login" className="font-semibold text-brand-600 hover:underline">Back to sign in</Link>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <div><label htmlFor="pw" className="label">New password</label><input id="pw" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" /></div>
        <div><label htmlFor="pw2" className="label">Confirm password</label><input id="pw2" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input" /><FieldError message={error} /></div>
        <button className="btn-primary w-full !py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Reset password</button>
      </form>
    </AuthLayout>
  );
}
