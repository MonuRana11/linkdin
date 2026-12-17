import mongoose from "mongoose";

const imageSchema = new mongoose.Schema({ url: { type: String, default: "" }, publicId: { type: String, default: "" } }, { _id: false });

const educationSchema = new mongoose.Schema({
  school: { type: String, required: [true, "School is required"], trim: true, maxlength: 120 },
  degree: { type: String, trim: true, maxlength: 120, default: "" },
  fieldOfStudy: { type: String, trim: true, maxlength: 120, default: "" },
  startYear: { type: Number, min: 1950, max: 2100 },
  endYear: { type: Number, min: 1950, max: 2100 },
});

const experienceSchema = new mongoose.Schema({
  title: { type: String, required: [true, "Title is required"], trim: true, maxlength: 120 },
  company: { type: String, required: [true, "Company is required"], trim: true, maxlength: 120 },
  location: { type: String, trim: true, maxlength: 120, default: "" },
  startDate: { type: Date },
  endDate: { type: Date },
  current: { type: Boolean, default: false },
  description: { type: String, trim: true, maxlength: 1000, default: "" },
});

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: [true, "First name is required"], trim: true, maxlength: 50 },
    lastName: { type: String, required: [true, "Last name is required"], trim: true, maxlength: 50 },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true, minlength: 3, maxlength: 30 },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
    },
    password: { type: String, required: true, select: false, minlength: 8 },
    role: { type: String, enum: ["user", "recruiter"], default: "user" },
    active: { type: Boolean, default: true },
    headline: { type: String, trim: true, maxlength: 220, default: "" },
    about: { type: String, trim: true, maxlength: 2600, default: "" },
    location: { type: String, trim: true, maxlength: 120, default: "" },
    phone: { type: String, trim: true, maxlength: 25, default: "" },
    profilePicture: { type: imageSchema, default: () => ({}) },
    coverImage: { type: imageSchema, default: () => ({}) },
    education: { type: [educationSchema], default: [] },
    experience: { type: [experienceSchema], default: [] },
    skills: { type: [String], default: [] },
    socialLinks: {
      website: { type: String, trim: true, default: "" },
      linkedin: { type: String, trim: true, default: "" },
      github: { type: String, trim: true, default: "" },
      twitter: { type: String, trim: true, default: "" },
    },
    lastSeen: { type: Date, default: Date.now },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

userSchema.virtual("name").get(function () {
  return `${this.firstName} ${this.lastName}`.trim();
});
userSchema.index({ firstName: "text", lastName: "text", headline: "text", username: "text" });

// Never leak sensitive fields.
userSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.resetPasswordToken;
    delete ret.resetPasswordExpires;
    delete ret.__v;
    delete ret.id;
    return ret;
  },
});

export const PUBLIC_USER_FIELDS = "firstName lastName username headline profilePicture location role";

export default mongoose.model("User", userSchema);
