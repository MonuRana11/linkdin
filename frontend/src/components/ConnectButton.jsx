import { useState } from "react";
import toast from "react-hot-toast";
import { UserPlus, Clock, Check, UserCheck } from "lucide-react";
import { connectionApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import { Spinner } from "./ui";

/** status: none | pending_sent | pending_received | connected. Calls onChange(newStatus, connectionId). */
export default function ConnectButton({ userId, status, connectionId, onChange, size = "" }) {
  const [busy, setBusy] = useState(false);
  const run = async (fn, next, msg) => {
    setBusy(true);
    try {
      const r = await fn();
      toast.success(msg);
      onChange?.(next, r?.connection?._id ?? connectionId);
    } catch (e) { toast.error(getErrorMessage(e)); } finally { setBusy(false); }
  };
  const cls = `${size}`;
  const icon = busy ? <Spinner className="h-4 w-4" /> : null;

  if (status === "connected") return <span className={`btn-ghost cursor-default ${cls}`}><UserCheck className="h-4 w-4" />Connected</span>;
  if (status === "pending_sent") {
    return <button className={`btn-outline ${cls}`} disabled={busy} onClick={() => run(() => connectionApi.cancel(connectionId), "none", "Request withdrawn")}>{icon || <Clock className="h-4 w-4" />}Pending</button>;
  }
  if (status === "pending_received") {
    return <button className={`btn-primary ${cls}`} disabled={busy} onClick={() => run(() => connectionApi.accept(connectionId), "connected", "Connection accepted")}>{icon || <Check className="h-4 w-4" />}Accept</button>;
  }
  return <button className={`btn-outline ${cls}`} disabled={busy} onClick={() => run(() => connectionApi.request(userId), "pending_sent", "Connection request sent")}>{icon || <UserPlus className="h-4 w-4" />}Connect</button>;
}
