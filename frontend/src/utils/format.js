export const fullName = (u) => (u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : "");
export const initials = (u) => `${u?.firstName?.[0] || ""}${u?.lastName?.[0] || ""}`.toUpperCase() || "?";

const UNITS = [
  ["y", 31536000], ["mo", 2592000], ["w", 604800], ["d", 86400], ["h", 3600], ["m", 60],
];
export const timeAgo = (date) => {
  if (!date) return "";
  const s = Math.max(Math.floor((Date.now() - new Date(date).getTime()) / 1000), 0);
  if (s < 45) return "just now";
  for (const [label, secs] of UNITS) if (s >= secs) return `${Math.floor(s / secs)}${label}`;
  return "just now";
};

export const clockTime = (date) =>
  new Date(date).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export const dateLabel = (date) => {
  const d = new Date(date);
  const today = new Date();
  const y = new Date(); y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });
};

export const monthYear = (date) =>
  date ? new Date(date).toLocaleDateString([], { month: "short", year: "numeric" }) : "";

export const JOB_TYPE_LABEL = {
  "full-time": "Full-time", "part-time": "Part-time", contract: "Contract", internship: "Internship", remote: "Remote",
};
