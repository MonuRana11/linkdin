import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { Loader2, X, AlertTriangle, Inbox } from "lucide-react";
import { initials } from "../utils/format";

export const Spinner = ({ className = "h-5 w-5" }) => <Loader2 className={`animate-spin ${className}`} aria-label="Loading" />;

export const Logo = ({ className = "" }) => (
  <span className={`inline-flex items-center gap-2 font-extrabold tracking-tight ${className}`}>
    <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">
      <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 8v16M16 14v10M16 17c0-2 1.4-3 3-3s3 1 3 3v7" />
      </svg>
    </span>
    <span className="text-xl text-brand-700">Linkd</span>
  </span>
);

const SIZES = { xs: "h-8 w-8 text-xs", sm: "h-10 w-10 text-sm", md: "h-12 w-12 text-base", lg: "h-16 w-16 text-xl", xl: "h-32 w-32 text-4xl" };
export const Avatar = ({ user, size = "sm", className = "", online }) => (
  <span className={`relative inline-flex shrink-0 ${className}`}>
    {user?.profilePicture?.url ? (
      <img src={user.profilePicture.url} alt={`${user.firstName || ""} ${user.lastName || ""}`.trim()} className={`${SIZES[size]} rounded-full object-cover`} loading="lazy" />
    ) : (
      <span aria-hidden className={`${SIZES[size]} grid place-items-center rounded-full bg-brand-100 font-bold text-brand-700`}>{initials(user)}</span>
    )}
    {online !== undefined && (
      <span title={online ? "Online" : "Offline"} className={`absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ring-white ${online ? "bg-ok" : "bg-slate-300"}`} />
    )}
  </span>
);

export const Skeleton = ({ className = "" }) => <div className={`skeleton ${className}`} />;

export const PostSkeleton = () => (
  <div className="card p-4" aria-hidden>
    <div className="flex gap-3"><Skeleton className="h-12 w-12 !rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-40" /><Skeleton className="h-3 w-24" /></div></div>
    <div className="mt-4 space-y-2"><Skeleton className="h-3 w-full" /><Skeleton className="h-3 w-11/12" /><Skeleton className="h-3 w-2/3" /></div>
    <Skeleton className="mt-4 h-40 w-full" />
  </div>
);

export const ListSkeleton = ({ rows = 4 }) => (
  <div className="space-y-3" aria-hidden>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center gap-3"><Skeleton className="h-12 w-12 !rounded-full" /><div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-1/3" /><Skeleton className="h-3 w-1/2" /></div></div>
    ))}
  </div>
);

export const EmptyState = ({ icon: Icon = Inbox, title, text, action }) => (
  <div className="flex flex-col items-center px-6 py-12 text-center">
    <span className="mb-3 grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600"><Icon className="h-7 w-7" /></span>
    <h3 className="text-base font-semibold">{title}</h3>
    {text && <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const ErrorState = ({ message = "Something went wrong.", onRetry }) => (
  <div role="alert" className="flex flex-col items-center px-6 py-10 text-center">
    <span className="mb-3 grid h-14 w-14 place-items-center rounded-full bg-red-50 text-danger"><AlertTriangle className="h-7 w-7" /></span>
    <h3 className="text-base font-semibold">We couldn't load this</h3>
    <p className="mt-1 max-w-sm text-sm text-muted">{message}</p>
    {onRetry && <button className="btn-outline mt-4" onClick={onRetry}>Try again</button>}
  </div>
);

export const Modal = ({ open, onClose, title, children, wide }) => {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose; // keep latest handler without re-running the effect on every render
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && closeRef.current();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    // Focus the dialog only if focus is not already inside it (e.g. an autofocused field).
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus();
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl ${wide ? "sm:max-w-2xl" : "sm:max-w-md"}`}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-muted hover:bg-black/5"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog = ({ open, title, message, confirmLabel = "Confirm", danger, loading, onConfirm, onCancel }) => (
  <Modal open={open} onClose={onCancel} title={title}>
    <p className="text-sm text-muted">{message}</p>
    <div className="mt-6 flex justify-end gap-2">
      <button className="btn-ghost" onClick={onCancel} disabled={loading}>Cancel</button>
      <button className={danger ? "btn-danger" : "btn-primary"} onClick={onConfirm} disabled={loading}>
        {loading && <Spinner className="h-4 w-4" />}{confirmLabel}
      </button>
    </div>
  </Modal>
);

export const UserLink = ({ user, children, className = "" }) => (
  <Link to={`/profile/${user?.username || user?._id}`} className={className}>{children}</Link>
);

export const FieldError = ({ message }) => (message ? <p className="field-error" role="alert">{message}</p> : null);
