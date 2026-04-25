const express = require("express");
const crypto = require("crypto");
const Claim = require("../models/Claim");
const LedgerEntry = require("../models/LedgerEntry");
const { authRequired, requireRole } = require("../middleware/auth");
const { addLedgerEntry } = require("../services/ledgerService");

const router = express.Router();

router.post("/", authRequired, requireRole("patient"), async (req, res) => {
  try {
    const { insurerId, recordIds, amount, notes } = req.body;
    const chainClaimId = `CLAIM_${crypto.randomUUID()}`;

    const claim = await Claim.create({
      patientId: req.user.id,
      insurerId,
      recordIds,
      amount,
      notes,
      blockchainClaimId: chainClaimId
    });

    const ledgerEntry = await addLedgerEntry({
      role: req.user.role,
      userId: req.user.id,
      userName: req.user.name,
      action: "Patient submitted claim",
      resourceType: "claim",
      resourceId: claim._id.toString(),
      metadata: { patientId: req.user.id, amount, insurerId, chainClaimId }
    });

    const fabric = {
      mode: "simulated-ledger",
      result: { status: "confirmed", txId: ledgerEntry.txId, blockNumber: ledgerEntry.blockNumber }
    };

    return res.status(201).json({ claim, fabric });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.get("/my", authRequired, async (req, res) => {
  const query = req.user.role === "patient"
    ? { patientId: req.user.id }
    : { insurerId: req.user.id };

  const claims = await Claim.find(query)
    .populate("patientId", "name")
    .populate("insurerId", "name")
    .sort({ createdAt: -1 });

  if (req.user.role === "patient") {
    const history = await LedgerEntry.find(
      { resourceType: "claim", userId: req.user.id },
      "txId blockNumber action metadata status createdAt"
    )
      .sort({ blockNumber: -1 })
      .lean();
    return res.json({ offChain: claims, onChain: history });
  }

  return res.json({ offChain: claims, onChain: [] });
});

router.patch(
  "/:id/status",
  authRequired,
  requireRole("insurance"),
  async (req, res) => {
    const { status, notes } = req.body;

    const claim = await Claim.findOneAndUpdate(
      { _id: req.params.id, insurerId: req.user.id },
      { status, notes },
      { new: true }
    );

    if (!claim) {
      return res.status(404).json({ message: "Claim not found" });
    }

    let fabric = { mode: "simulated-ledger", result: { status: "confirmed" } };
    if (status === "approved" || status === "rejected") {
      const ledgerEntry = await addLedgerEntry({
        role: req.user.role,
        userId: req.user.id,
        userName: req.user.name,
        action: status === "approved" ? "Insurance approved claim" : "Insurance rejected claim",
        resourceType: "claim",
        resourceId: claim._id.toString(),
        metadata: {
          patientId: claim.patientId.toString(),
          chainClaimRef: claim.blockchainClaimId || claim._id.toString(),
          notes: notes || ""
        }
      });

      fabric = {
        mode: "simulated-ledger",
        result: { status: "confirmed", txId: ledgerEntry.txId, blockNumber: ledgerEntry.blockNumber }
      };
    }

    return res.json({ claim, fabric });
  }
);

module.exports = router;
