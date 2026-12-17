import { useState, useRef, useEffect } from "react";
import { Link, NavLink, useNavigate, useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Home, Users, Briefcase, MessageSquare, Bell, Search, ChevronDown, LogOut, UserRound, Settings } from "lucide-react";
import toast from "react-hot-toast";
import { Avatar, Logo } from "./ui";
import { logout } from "../store/authSlice";
import { fullName } from "../utils/format";

const NAV = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/network", label: "My Network", icon: Users },
  { to: "/jobs", label: "Jobs", icon: Briefcase },
  { to: "/messaging", label: "Messaging", icon: MessageSquare, badge: "messages" },
  { to: "/notifications", label: "Notifications", icon: Bell, badge: "notifications" },
];

const Badge = ({ n }) => (n > 0 ? (
  <span className="absolute -right-2 -top-1.5 grid min-w-[1.15rem] place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-[1.15rem] text-white" aria-label={`${n} unread`}>{n > 99 ? "99+" : n}</span>
) : null);

export default function Navbar() {
  const user = useSelector((s) => s.auth.user);
  const alerts = useSelector((s) => s.alerts);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    const term = q.trim();
    if (term) navigate(`/search?q=${encodeURIComponent(term)}`);
  };

  const onLogout = async () => {
    await dispatch(logout());
    toast.success("Logged out");
    navigate("/login");
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-3 sm:px-4">
          <Link to="/" aria-label="Linkd home"><Logo /></Link>
          <form onSubmit={submit} role="search" className="relative ml-1 hidden max-w-xs flex-1 sm:block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people, jobs, posts, companies" aria-label="Search"
              className="w-full rounded-lg bg-canvas py-2 pl-9 pr-3 text-sm outline-none ring-brand-600/30 focus:bg-white focus:ring-2" />
          </form>

          <nav className="ml-auto hidden items-center md:flex" aria-label="Primary">
            {NAV.map(({ to, label, icon: Icon, end, badge }) => (
              <NavLink key={to} to={to} end={end}
                className={({ isActive }) => `relative flex w-24 flex-col items-center gap-0.5 border-b-2 px-2 py-2 text-xs ${isActive ? "border-ink text-ink" : "border-transparent text-muted hover:text-ink"}`}>
                <span className="relative"><Icon className="h-5 w-5" />{badge && <Badge n={alerts[badge]} />}</span>
                {label}
              </NavLink>
            ))}
          </nav>

          <form onSubmit={submit} role="search" className="relative ml-auto flex-1 sm:hidden">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search"
              className="w-full rounded-lg bg-canvas py-2 pl-9 pr-3 text-sm outline-none focus:bg-white focus:ring-2 focus:ring-brand-600/30" />
          </form>

          <div className="relative" ref={menuRef}>
            <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className="flex flex-col items-center text-xs text-muted hover:text-ink">
              <Avatar user={user} size="xs" />
              <span className="hidden items-center md:flex">Me <ChevronDown className="h-3 w-3" /></span>
            </button>
            {open && (
              <div role="menu" className="card absolute right-0 mt-2 w-64 overflow-hidden p-1 shadow-xl">
                <Link to="/profile" onClick={() => setOpen(false)} className="mb-1 flex items-center gap-3 rounded-lg p-3 hover:bg-canvas">
                  <Avatar user={user} size="md" />
                  <span className="min-w-0"><span className="block truncate font-semibold">{fullName(user)}</span><span className="block truncate text-xs text-muted">{user?.headline || "View profile"}</span></span>
                </Link>
                <Link role="menuitem" to="/profile" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-canvas"><UserRound className="h-4 w-4" />View profile</Link>
                <Link role="menuitem" to="/profile/edit" onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-canvas"><Settings className="h-4 w-4" />Edit profile</Link>
                <button role="menuitem" onClick={onLogout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-danger hover:bg-red-50"><LogOut className="h-4 w-4" />Sign out</button>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav aria-label="Mobile primary" className="fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV.map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${isActive ? "text-brand-600" : "text-muted"}`}>
            <span className="relative"><Icon className="h-5 w-5" />{badge && <Badge n={alerts[badge]} />}</span>
            {label.replace("My ", "")}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
