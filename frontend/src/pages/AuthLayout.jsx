import { Link } from "react-router-dom";
import { Logo } from "../components/ui";

const NODES = [[60, 70], [150, 40], [240, 95], [105, 150], [200, 185], [300, 150], [45, 235], [150, 265], [270, 255]];
const EDGES = [[0, 1], [1, 2], [0, 3], [3, 4], [2, 4], [2, 5], [3, 6], [3, 7], [4, 7], [4, 8], [5, 8], [1, 3]];

const NetworkArt = () => (
  <svg viewBox="0 0 340 300" className="w-full max-w-sm" role="img" aria-label="Illustration of a growing professional network">
    <g stroke="#b6d2ff" strokeWidth="1.6">{EDGES.map(([a, b], i) => <line key={i} x1={NODES[a][0]} y1={NODES[a][1]} x2={NODES[b][0]} y2={NODES[b][1]} />)}</g>
    {NODES.map(([x, y], i) => (
      <g key={i}>
        <circle cx={x} cy={y} r={i === 3 ? 22 : 14} fill={i === 3 ? "#ffffff" : "#2b78e4"} stroke="#ffffff" strokeWidth="3" />
        {i === 3 && <text x={x} y={y + 6} textAnchor="middle" fontSize="16" fontWeight="800" fill="#0847a3">You</text>}
      </g>
    ))}
  </svg>
);

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-brand-900 p-12 text-white lg:flex">
        <Link to="/login" className="[&_span]:!text-white [&>span>span:first-child]:!bg-white [&>span>span:first-child]:!text-brand-700"><Logo /></Link>
        <div>
          <NetworkArt />
          <h2 className="mt-8 max-w-md text-4xl font-extrabold leading-tight">Your next opportunity is one introduction away.</h2>
          <p className="mt-3 max-w-md text-brand-200">Build your profile, grow your network and get discovered by people who are hiring.</p>
        </div>
        <p className="text-sm text-brand-200">© {new Date().getFullYear()} Linkd</p>
      </aside>
      <main className="flex items-center justify-center bg-white px-5 py-10 sm:px-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-muted">{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <p className="mt-6 text-center text-sm text-muted">{footer}</p>}
        </div>
      </main>
    </div>
  );
}
