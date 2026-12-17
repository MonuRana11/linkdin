import Job from "../models/Job.js";
import Company from "../models/Company.js";
import JobApplication from "../models/JobApplication.js";
import AppError from "../utils/AppError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { ok, created, parsePagination, pageMeta, escapeRegex } from "../utils/response.js";
import { USER_FIELDS } from "../services/serializers.js";

const companyPop = { path: "company", select: "name industry location website" };

const upsertCompany = async (name, owner, industry) => {
  const nameKey = name.trim().toLowerCase();
  let company = await Company.findOne({ nameKey });
  if (!company) company = await Company.create({ name: name.trim(), nameKey, owner, industry: industry || "" });
  return company;
};

export const buildJobFilter = ({ q, location, type }) => {
  const filter = { active: true };
  if (q) filter.$or = [{ title: new RegExp(escapeRegex(q), "i") }, { description: new RegExp(escapeRegex(q), "i") }];
  if (location) filter.location = new RegExp(escapeRegex(location), "i");
  if (type) filter.type = type;
  return filter;
};

export const listJobs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = buildJobFilter(req.query);
  if (req.query.company) {
    const companies = await Company.find({ name: new RegExp(escapeRegex(req.query.company), "i") }).select("_id");
    filter.company = { $in: companies.map((c) => c._id) };
  }
  const [jobs, total] = await Promise.all([
    Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate(companyPop),
    Job.countDocuments(filter),
  ]);
  ok(res, { jobs, pagination: pageMeta(page, limit, total) });
});

export const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate(companyPop).populate("postedBy", USER_FIELDS);
  if (!job) throw new AppError("Job not found", 404);
  const [applied, applicantsCount] = await Promise.all([
    JobApplication.exists({ job: job._id, applicant: req.user._id }),
    String(job.postedBy._id) === String(req.user._id) ? JobApplication.countDocuments({ job: job._id }) : null,
  ]);
  ok(res, { job, hasApplied: Boolean(applied), applicantsCount });
});

export const createJob = asyncHandler(async (req, res) => {
  const { companyName, industry, ...rest } = req.body;
  const company = await upsertCompany(companyName, req.user._id, industry);
  const job = await Job.create({ ...rest, company: company._id, postedBy: req.user._id });
  await job.populate(companyPop);
  created(res, { job }, "Job created");
});

const ownJob = async (id, user) => {
  const job = await Job.findById(id);
  if (!job) throw new AppError("Job not found", 404);
  if (String(job.postedBy) !== String(user._id)) throw new AppError("You can only manage your own job listings", 403);
  return job;
};

export const updateJob = asyncHandler(async (req, res) => {
  const job = await ownJob(req.params.id, req.user);
  const { companyName, industry, ...rest } = req.body;
  if (companyName) job.company = (await upsertCompany(companyName, req.user._id, industry))._id;
  job.set(rest);
  await job.save();
  await job.populate(companyPop);
  ok(res, { job }, "Job updated");
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await ownJob(req.params.id, req.user);
  await Promise.all([job.deleteOne(), JobApplication.deleteMany({ job: job._id })]);
  ok(res, {}, "Job deleted");
});

export const myPostedJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ postedBy: req.user._id }).sort({ createdAt: -1 }).populate(companyPop).lean();
  const counts = await JobApplication.aggregate([
    { $match: { job: { $in: jobs.map((j) => j._id) } } },
    { $group: { _id: "$job", count: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  ok(res, { jobs: jobs.map((j) => ({ ...j, applicantsCount: map[String(j._id)] || 0 })) });
});

export const apply = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job || !job.active) throw new AppError("Job not found or no longer accepting applications", 404);
  if (String(job.postedBy) === String(req.user._id)) throw new AppError("You cannot apply to your own job listing", 400);
  if (await JobApplication.exists({ job: job._id, applicant: req.user._id })) {
    throw new AppError("You have already applied to this job", 409);
  }
  const application = await JobApplication.create({ job: job._id, applicant: req.user._id, coverLetter: req.body.coverLetter });
  created(res, { application }, "Application submitted");
});

export const myApplications = asyncHandler(async (req, res) => {
  const applications = await JobApplication.find({ applicant: req.user._id })
    .sort({ createdAt: -1 })
    .populate({ path: "job", populate: companyPop });
  ok(res, { applications: applications.filter((a) => a.job) });
});

export const jobApplications = asyncHandler(async (req, res) => {
  await ownJob(req.params.id, req.user);
  const applications = await JobApplication.find({ job: req.params.id })
    .sort({ createdAt: -1 })
    .populate("applicant", `${USER_FIELDS} email about skills`);
  ok(res, { applications });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const application = await JobApplication.findById(req.params.id);
  if (!application) throw new AppError("Application not found", 404);
  await ownJob(application.job, req.user);
  application.status = req.body.status;
  await application.save();
  ok(res, { application }, "Application updated");
});
