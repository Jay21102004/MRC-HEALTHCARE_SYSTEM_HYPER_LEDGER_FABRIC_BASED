const express = require("express");
const LedgerEntry = require("../models/LedgerEntry");
const { authRequired } = require("../middleware/auth");
const { addLedgerEntry, ledgerSummary } = require("../services/ledgerService");

const router = express.Router();

router.post("/", authRequired, async (req, res) => {
  try {
    const { action, resourceType, resourceId, metadata } = req.body;
    if (!action) {
      return res.status(400).json({ message: "Action is required" });
    }

    const entry = await addLedgerEntry({
      role: req.user.role,
      userId: req.user.id,
      userName: req.user.name,
      action,
      resourceType: resourceType || "manual",
      resourceId: resourceId || "n/a",
      metadata: metadata || {}
    });

    return res.status(201).json(entry);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.get("/", authRequired, async (req, res) => {
  try {
    const logs = await LedgerEntry.find(
      {},
      "txId blockNumber role userName action status createdAt"
    )
      .sort({ blockNumber: -1 })
      .limit(Number(req.query.limit || 100));

    return res.json(logs);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

router.get("/summary", authRequired, async (_req, res) => {
  try {
    const summary = await ledgerSummary();
    return res.json(summary);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
