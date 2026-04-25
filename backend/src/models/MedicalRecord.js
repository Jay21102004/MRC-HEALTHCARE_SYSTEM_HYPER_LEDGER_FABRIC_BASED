const mongoose = require("mongoose");

const medicalRecordSchema = new mongoose.Schema(
  {
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["diagnosis", "prescription", "lab-report", "pharmacy-update"],
      required: true
    },
    title: { type: String, required: true },
    content: { type: String, required: true },
    ipfsHash: { type: String },
    blockchainTxId: { type: String }
  },
  { timestamps: true }
);

module.exports = mongoose.model("MedicalRecord", medicalRecordSchema);
