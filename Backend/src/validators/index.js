import { z } from "zod";
import { JOB_TYPES } from "../models/Job.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const trimmed = (min, max, label) =>
  z.string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .trim().min(min, `${label} is required`).max(max, `${label} is too long`);
const optionalText = (max) => z.string().trim().max(max).optional();
const password = z.string({ required_error: "Password is required" }).min(8, "Password must be at least 8 characters").max(72, "Password is too long");

export const registerSchema = z.object({
  firstName: trimmed(1, 50, "First name"),
  lastName: trimmed(1, 50, "Last name"),
  email: z.string({ required_error: "Email is required" }).trim().toLowerCase().email("Please provide a valid email"),
  password,
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_.-]{3,30}$/, "Username must be 3-30 chars (letters, numbers, . _ -)").optional(),
  role: z.enum(["user", "recruiter"]).default("user"),
});

export const loginSchema = z.object({
  email: z.string({ required_error: "Email is required" }).trim().toLowerCase().email("Please provide a valid email"),
  password: z.string({ required_error: "Password is required" }).min(1, "Password is required"),
});

export const forgotSchema = z.object({ email: z.string({ required_error: "Email is required" }).trim().toLowerCase().email("Please provide a valid email") });
export const resetSchema = z.object({ password });

export const profileSchema = z.object({
  firstName: trimmed(1, 50, "First name").optional(),
  lastName: trimmed(1, 50, "Last name").optional(),
  headline: optionalText(220),
  about: optionalText(2600),
  location: optionalText(120),
  phone: z.string().trim().regex(/^[0-9+()\-\s]{0,25}$/, "Invalid phone number").optional(),
  socialLinks: z.object({
    website: optionalText(200), linkedin: optionalText(200), github: optionalText(200), twitter: optionalText(200),
  }).partial().optional(),
}).strict();

export const skillSchema = z.object({ skill: trimmed(1, 40, "Skill") });
export const educationSchema = z.object({
  school: trimmed(1, 120, "School"),
  degree: optionalText(120), fieldOfStudy: optionalText(120),
  startYear: z.coerce.number().int().min(1950).max(2100).optional(),
  endYear: z.coerce.number().int().min(1950).max(2100).optional(),
});
export const experienceSchema = z.object({
  title: trimmed(1, 120, "Title"), company: trimmed(1, 120, "Company"),
  location: optionalText(120), description: optionalText(1000),
  startDate: z.coerce.date().optional(), endDate: z.coerce.date().optional(),
  current: z.boolean().optional(),
});

export const postSchema = z.object({ content: z.string().trim().max(3000, "Post is too long").optional() });
export const postUpdateSchema = z.object({ content: trimmed(1, 3000, "Content") });
export const commentSchema = z.object({ content: trimmed(1, 1000, "Comment") });

export const messageSchema = z.object({ to: objectId, content: trimmed(1, 2000, "Message") });

export const jobSchema = z.object({
  title: trimmed(2, 150, "Title"),
  companyName: trimmed(2, 120, "Company"),
  location: trimmed(2, 120, "Location"),
  type: z.enum(JOB_TYPES, { errorMap: () => ({ message: `Type must be one of: ${JOB_TYPES.join(", ")}` }) }),
  description: trimmed(10, 5000, "Description"),
  requirements: z.array(z.string().trim().min(1).max(200)).max(20).optional(),
  salary: optionalText(80),
  industry: optionalText(120),
  active: z.boolean().optional(),
});
export const jobUpdateSchema = jobSchema.partial();
export const applySchema = z.object({ coverLetter: z.string().trim().max(3000).optional() });
export const applicationStatusSchema = z.object({ status: z.enum(["submitted", "reviewing", "shortlisted", "rejected"]) });

export const idParam = (name = "id") => z.object({ [name]: objectId });
