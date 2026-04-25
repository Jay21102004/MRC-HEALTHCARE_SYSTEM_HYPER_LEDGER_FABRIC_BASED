const mongoose = require("mongoose");

const ledgerEntrySchema = new mongoose.Schema(
  {
    txId: { type: String, required: true, unique: true, index: true },
    blockNumber: { type: Number, required: true, unique: true, index: true },
    role: {
      type: String,
      enum: ["system", "patient", "doctor", "lab", "pharmacy", "insurance"],
      required: true
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    userName: { type: String, default: "System" },
    action: { type: String, required: true },
    resourceType: { type: String, default: "workflow" },
    resourceId: { type: String, default: "n/a" },
    fakeHash: { type: String, required: true },
    status: { type: String, enum: ["confirmed"], default: "confirmed" },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} }
  },
  { timestamps: true }
);

module.exports = mongoose.model("LedgerEntry", ledgerEntrySchema);
