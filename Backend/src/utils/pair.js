// Deterministic key for an unordered pair of user ids (used for unique indexes).
export const pairKey = (a, b) => [String(a), String(b)].sort().join("_");
