import Company from "../models/Company.js";
import Job from "../models/Job.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ok, parsePagination, pageMeta, escapeRegex } from "../utils/response.js";

export const listCompanies = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = req.query.q ? { name: new RegExp(escapeRegex(req.query.q), "i") } : {};
  const [companies, total] = await Promise.all([
    Company.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Company.countDocuments(filter),
  ]);
  ok(res, { companies, pagination: pageMeta(page, limit, total) });
});

export const getCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new AppError("Company not found", 404);
  const jobs = await Job.find({ company: company._id, active: true }).sort({ createdAt: -1 }).limit(20);
  ok(res, { company, jobs });
});
