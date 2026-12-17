import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    content: { type: String, trim: true, maxlength: 3000, default: "" },
    image: { url: { type: String, default: "" }, publicId: { type: String, default: "" } },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    commentsCount: { type: Number, default: 0 },
    sharesCount: { type: Number, default: 0 },
    sharedFrom: { type: mongoose.Schema.Types.ObjectId, ref: "Post", default: null },
    edited: { type: Boolean, default: false },
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ content: "text" });
postSchema.pre("validate", function (next) {
  if (!this.content && !this.image?.url && !this.sharedFrom) {
    this.invalidate("content", "A post needs text or an image");
  }
  next();
});

export default mongoose.model("Post", postSchema);
