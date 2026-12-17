import mongoose from "mongoose";

const connectionSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: ["pending", "accepted"], default: "pending", index: true },
    // Unordered pair key guarantees no duplicate (A->B or B->A) requests, enforced by the database.
    pairKey: { type: String, required: true, unique: true },
  },
  { timestamps: true }
);

export default mongoose.model("Connection", connectionSchema);
