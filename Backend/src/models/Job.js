import mongoose from "mongoose";

export const JOB_TYPES = ["full-time", "part-time", "contract", "internship", "remote"];

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Job title is required"], trim: true, maxlength: 150 },
    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    location: { type: String, required: [true, "Location is required"], trim: true, maxlength: 120 },
    type: { type: String, enum: JOB_TYPES, required: true },
    description: { type: String, required: [true, "Description is required"], trim: true, maxlength: 5000 },
    requirements: { type: [String], default: [] },
    salary: { type: String, trim: true, default: "" },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
jobSchema.index({ title: "text", description: "text" });
jobSchema.index({ createdAt: -1 });

export default mongoose.model("Job", jobSchema);
