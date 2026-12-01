import mongoose from "mongoose";

const timetableSchema = new mongoose.Schema(
  {
    class: { type: mongoose.Schema.Types.ObjectId, ref: "SchoolClass", required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    day: { type: String, enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], required: true },
    startTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    endTime: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    room: { type: String, trim: true }
  },
  { timestamps: true }
);

timetableSchema.pre("validate", async function validatePeriod() {
  if (!this.startTime || !this.endTime || !this.class || !this.day) return;
  if (this.endTime <= this.startTime) {
    this.invalidate("endTime", "Period end time must be after its start time.");
    return;
  }
  const conflict = await this.constructor.findOne({
    _id: { $ne: this._id },
    class: this.class,
    day: this.day,
    startTime: { $lt: this.endTime },
    endTime: { $gt: this.startTime }
  }).select("_id");
  if (conflict) this.invalidate("startTime", "This period overlaps another class period.");
});

timetableSchema.index({ class: 1, day: 1, startTime: 1 }, { unique: true });
export default mongoose.model("Timetable", timetableSchema);
