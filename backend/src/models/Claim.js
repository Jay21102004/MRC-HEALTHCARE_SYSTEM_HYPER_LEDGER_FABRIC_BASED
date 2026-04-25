const mongoose = require("mongoose");

const claimSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    insurerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    blockchainClaimId: { type: String },
    recordIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "MedicalRecord" }],
    amount: { type: Number, required: true },
    status: {
      type: String,
      enum: ["submitted", "under-review", "approved", "rejected"],
      default: "submitted"
    },
    notes: { type: String, default: "" }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Claim", claimSchema);
