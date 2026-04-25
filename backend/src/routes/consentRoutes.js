const express = require("express");
const crypto = require("crypto");
const Consent = require("../models/Consent");
const { authRequired, requireRole } = require("../middleware/auth");
const { addLedgerEntry } = require("../services/ledgerService");

const router = express.Router();

router.post("/", authRequired, requireRole("patient"), async (req, res) => {
  try {
    const { granteeId, permissions, expiresAt, scope } = req.body;

    const consent = await Consent.create({
      patientId: req.user.id,
      granteeId,
      permissions,
      expiresAt
    });

    const consentId = `CONSENT_${crypto.randomUUID()}`;

    const ledgerEntry = await addLedgerEntry({
      role: req.user.role,
      userId: req.user.id,
      userName: req.user.name,
      action: "Patient granted consent",
      resourceType: "consent",
      resourceId: consent._id.toString(),
      metadata: {
        consentRef: consentId,
        patientId: req.user.id,
        granteeId,
        scope: scope || "doctor",
        permissions
      }
    });

    const fabric = {
      mode: "simulated-ledger",
      result: { status: "confirmed", txId: ledgerEntry.txId, blockNumber: ledgerEntry.blockNumber }
    };

    return res.status(201).json({ consent, fabric });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.get("/my", authRequired, async (req, res) => {
  const query = req.user.role === "patient"
    ? { patientId: req.user.id }
    : { granteeId: req.user.id, active: true };

  const consents = await Consent.find(query)
    .populate("patientId", "name role")
    .populate("granteeId", "name role")
    .sort({ createdAt: -1 });

  return res.json(consents);
});

router.patch("/:id/revoke", authRequired, requireRole("patient"), async (req, res) => {
  try {
    const consent = await Consent.findOneAndUpdate(
      { _id: req.params.id, patientId: req.user.id },
      { active: false },
      { new: true }
    );

    if (!consent) {
      return res.status(404).json({ message: "Consent not found" });
    }

    const ledgerEntry = await addLedgerEntry({
      role: req.user.role,
      userId: req.user.id,
      userName: req.user.name,
      action: "Patient revoked consent",
      resourceType: "consent",
      resourceId: consent._id.toString(),
      metadata: { patientId: req.user.id, granteeId: consent.granteeId.toString() }
    });

    const fabric = {
      mode: "simulated-ledger",
      result: { status: "confirmed", txId: ledgerEntry.txId, blockNumber: ledgerEntry.blockNumber }
    };

    return res.json({ consent, fabric });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
