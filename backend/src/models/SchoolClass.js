import mongoose from "mongoose";

const schoolClassSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    section: { type: String, required: true, trim: true },
    classTeacher: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    subjects: [{ type: mongoose.Schema.Types.ObjectId, ref: "Subject" }],
    room: { type: String, trim: true }
  },
  { timestamps: true }
);

schoolClassSchema.index({ name: 1, section: 1 }, { unique: true });
export default mongoose.model("SchoolClass", schoolClassSchema);
