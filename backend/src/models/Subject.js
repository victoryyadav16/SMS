import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, uppercase: true, trim: true, unique: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    classes: [{ type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass" }]
  },
  { timestamps: true }
);

export default mongoose.model("Subject", subjectSchema);
