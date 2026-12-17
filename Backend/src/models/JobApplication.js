import mongoose from "mongoose";

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    coverLetter: { type: String, trim: true, maxlength: 3000, default: "" },
    status: { type: String, enum: ["submitted", "reviewing", "shortlisted", "rejected"], default: "submitted" },
  },
  { timestamps: true }
);
applicationSchema.index({ job: 1, applicant: 1 }, { unique: true });

export default mongoose.model("JobApplication", applicationSchema);
