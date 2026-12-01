import mongoose from "mongoose";

const feeSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    amountDue: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, default: 0, min: 0 },
    dueDate: { type: Date, required: true },
    paymentStatus: { type: String, enum: ["Pending", "Partial", "Paid"], default: "Pending" }
  },
  { timestamps: true }
);

feeSchema.pre("validate", function validateAmounts() {
  if (this.amountPaid > this.amountDue) this.invalidate("amountPaid", "Amount paid cannot exceed amount due.");
});

feeSchema.pre("save", function setPaymentStatus() {
  if (this.amountPaid >= this.amountDue) this.paymentStatus = "Paid";
  else if (this.amountPaid > 0) this.paymentStatus = "Partial";
  else this.paymentStatus = "Pending";
});

export default mongoose.model("Fee", feeSchema);
