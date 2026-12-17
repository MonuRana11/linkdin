export const ok = (res, data = {}, message, status = 200) =>
  res.status(status).json({ success: true, ...(message && { message }), data });

export const created = (res, data, message) => ok(res, data, message, 201);

export const parsePagination = (query, defaults = { limit: 10, max: 50 }) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(query.limit, 10) || defaults.limit, 1), defaults.max);
  return { page, limit, skip: (page - 1) * limit };
};

export const pageMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(Math.ceil(total / limit), 1),
  hasMore: page * limit < total,
});

export const escapeRegex = (s = "") => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
