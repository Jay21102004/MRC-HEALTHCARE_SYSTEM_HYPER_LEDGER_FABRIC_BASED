const express = require("express");
const crypto = require("crypto");
const MedicalRecord = require("../models/MedicalRecord");
const Consent = require("../models/Consent");
const LedgerEntry = require("../models/LedgerEntry");
const { authRequired, requireRole } = require("../middleware/auth");
const { hashBuffer } = require("../services/offchain/fileStorageService");
const { addLedgerEntry } = require("../services/ledgerService");

const router = express.Router();

async function hasActiveReadConsent(patientId, granteeId) {
  const consent = await Consent.findOne({
    patientId,
    granteeId,
    active: true,
    permissions: { $in: ["read", "write"] }
  });

  if (!consent) {
    return false;
  }

  if (consent.expiresAt && consent.expiresAt < new Date()) {
    return false;
  }

  return true;
}

router.post(
  "/",
  authRequired,
  requireRole("doctor", "lab", "pharmacy"),
  async (req, res) => {
    try {
      const { patientId, type, title, content, ipfsHash } = req.body;
      const allowed = await hasActiveReadConsent(patientId, req.user.id);

      if (!allowed) {
        return res.status(403).json({ message: "No active consent" });
      }

      const contentHash = hashBuffer(Buffer.from(content || ""));
      const record = await MedicalRecord.create({
        patientId,
        createdBy: req.user.id,
        type,
        title,
        content,
        ipfsHash: ipfsHash || contentHash
      });

      const blockchainRecordId = `REC_${crypto.randomUUID()}`;
      const operation = req.user.role === "doctor"
        ? "Doctor uploaded prescription"
        : req.user.role === "lab"
          ? "Lab uploaded report"
          : "Pharmacy dispensed medicine";

      const ledgerEntry = await addLedgerEntry({
        role: req.user.role,
        userId: req.user.id,
        userName: req.user.name,
        action: operation,
        resourceType: "medical-record",
        resourceId: record._id.toString(),
        metadata: {
          blockchainRecordId,
          patientId,
          createdBy: req.user.id,
          hash: ipfsHash || contentHash,
          type,
          title
        }
      });

      const fabric = {
        mode: "simulated-ledger",
        result: { status: "confirmed", txId: ledgerEntry.txId, blockNumber: ledgerEntry.blockNumber }
      };

      record.blockchainTxId = ledgerEntry.txId || blockchainRecordId;
      await record.save();

      return res.status(201).json({ record, fabric });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  }
);

router.get("/patient/:patientId", authRequired, async (req, res) => {
  const { patientId } = req.params;
  const isSelf = req.user.id === patientId;

  if (!isSelf) {
    const allowed = await hasActiveReadConsent(patientId, req.user.id);
    if (!allowed && req.user.role !== "insurance") {
      return res.status(403).json({ message: "No access to records" });
    }
  }

  const records = await MedicalRecord.find({ patientId })
    .populate("createdBy", "name role")
    .sort({ createdAt: -1 });

  const onChainRecords = await LedgerEntry.find(
    { resourceType: "medical-record", "metadata.patientId": patientId },
    "txId blockNumber action metadata createdAt"
  )
    .sort({ blockNumber: -1 })
    .lean();

  return res.json({ offChain: records, onChain: onChainRecords });
});

module.exports = router;
