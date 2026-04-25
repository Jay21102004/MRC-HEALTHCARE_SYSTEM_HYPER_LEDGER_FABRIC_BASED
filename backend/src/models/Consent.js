const mongoose = require("mongoose");

const consentSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    granteeId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    permissions: {
      type: [String],
      default: ["read"],
      enum: ["read", "write"]
    },
    active: { type: Boolean, default: true },
    expiresAt: { type: Date }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Consent", consentSchema);
