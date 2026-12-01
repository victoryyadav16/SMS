import mongoose from "mongoose";

const examSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    class: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass", required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    examDate: { type: Date, required: true },
    maxMarks: { type: Number, required: true, min: 1 },
    results: [
      {
        student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        obtainedMarks: { type: Number, required: true, min: 0 },
        remarks: { type: String, trim: true, maxlength: 500 }
      }
    ]
  },
  { timestamps: true }
);

examSchema.pre("validate", function validateResults() {
  for (const result of this.results) {
    if (result.obtainedMarks > this.maxMarks) {
      result.invalidate("obtainedMarks", "Obtained marks cannot exceed maximum marks.");
    }
  }
});

export default mongoose.model("Exam", examSchema);
