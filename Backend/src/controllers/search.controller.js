import User from "../models/User.js";
import Post from "../models/Post.js";
import Job from "../models/Job.js";
import Company from "../models/Company.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ok, parsePagination, pageMeta, escapeRegex } from "../utils/response.js";
import { buildJobFilter } from "./job.controller.js";
import { USER_FIELDS } from "../services/serializers.js";
import { populatePost, shapePost } from "./post.controller.js";

// Global search. type=all returns the top few of each kind; a specific type is paginated.
export const search = asyncHandler(async (req, res) => {
  const { q = "", type = "all", location, jobType, industry } = req.query;
  const term = String(q).trim();
  const rx = new RegExp(escapeRegex(term), "i");
  const isAll = type === "all";
  const { page, limit, skip } = parsePagination(req.query, { limit: isAll ? 5 : 10, max: 30 });
  const slice = (query) => query.skip(skip).limit(limit);

  const userFilter = {
    active: true,
    ...(term && { $or: [{ firstName: rx }, { lastName: rx }, { username: rx }, { headline: rx }, { skills: rx }] }),
    ...(location && { location: new RegExp(escapeRegex(location), "i") }),
  };
  const postFilter = term ? { content: rx } : {};
  const jobFilter = buildJobFilter({ q: term, location, type: jobType });
  const companyFilter = {
    ...(term && { name: rx }),
    ...(industry && { industry: new RegExp(escapeRegex(industry), "i") }),
    ...(location && { location: new RegExp(escapeRegex(location), "i") }),
  };

  const want = (t) => isAll || type === t;
  const [users, posts, jobs, companies, uTotal, pTotal, jTotal, cTotal] = await Promise.all([
    want("users") ? slice(User.find(userFilter).select(`${USER_FIELDS} skills`).sort({ createdAt: -1 })) : [],
    want("posts") ? slice(Post.find(postFilter).sort({ createdAt: -1 }).populate(populatePost)) : [],
    want("jobs") ? slice(Job.find(jobFilter).sort({ createdAt: -1 }).populate("company", "name location")) : [],
    want("companies") ? slice(Company.find(companyFilter).sort({ name: 1 })) : [],
    want("users") ? User.countDocuments(userFilter) : 0,
    want("posts") ? Post.countDocuments(postFilter) : 0,
    want("jobs") ? Job.countDocuments(jobFilter) : 0,
    want("companies") ? Company.countDocuments(companyFilter) : 0,
  ]);

  const totals = { users: uTotal, posts: pTotal, jobs: jTotal, companies: cTotal };
  const results = {
    users, jobs, companies,
    posts: posts.map((p) => shapePost(p, req.user._id)),
  };
  const pagination = isAll ? undefined : pageMeta(page, limit, totals[type] ?? 0);
  ok(res, { query: term, type, results, totals, ...(pagination && { pagination }) });
});
