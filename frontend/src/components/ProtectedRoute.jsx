import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { Spinner } from "./ui";

export const FullPageSpinner = () => (
  <div className="grid min-h-screen place-items-center text-brand-600"><Spinner className="h-8 w-8" /></div>
);

export function ProtectedRoute() {
  const { user, initializing } = useSelector((s) => s.auth);
  const location = useLocation();
  if (initializing) return <FullPageSpinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
}

export function GuestRoute() {
  const { user, initializing } = useSelector((s) => s.auth);
  if (initializing) return <FullPageSpinner />;
  if (user) return <Navigate to="/" replace />;
  return <Outlet />;
}

export function RecruiterRoute() {
  const user = useSelector((s) => s.auth.user);
  if (user?.role !== "recruiter") return <Navigate to="/jobs" replace />;
  return <Outlet />;
}
