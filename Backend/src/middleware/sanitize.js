// Protects against NoSQL operator injection ($where, $gt, dotted keys) and strips HTML tags from strings.
// Mutates in place because `req.query` is a read-only getter in Express 5.
const clean = (obj) => {
  if (Array.isArray(obj)) return obj.forEach((v, i) => { obj[i] = cleanValue(v); });
  if (obj && typeof obj === "object") {
    for (const key of Object.keys(obj)) {
      if (key.startsWith("$") || key.includes(".")) {
        delete obj[key];
        continue;
      }
      obj[key] = cleanValue(obj[key]);
    }
  }
};

const cleanValue = (v) => {
  if (typeof v === "string") return v.replace(/<[^>]*>/g, "").replace(/\0/g, "");
  if (v && typeof v === "object") clean(v);
  return v;
};

export default (req, res, next) => {
  ["body", "params", "query"].forEach((k) => req[k] && typeof req[k] === "object" && clean(req[k]));
  next();
};
