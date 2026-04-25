const express = require("express");
const { authRequired } = require("../middleware/auth");
const LedgerEntry = require("../models/LedgerEntry");

const router = express.Router();

router.get("/patient/:patientId", authRequired, async (req, res) => {
  try {
    const patientId = req.params.patientId;
    const auditTrail = await LedgerEntry.find(
      {
        $or: [
          { "metadata.patientId": patientId },
          { userId: patientId }
        ]
      },
      "txId blockNumber action status metadata createdAt"
    )
      .sort({ blockNumber: -1 })
      .lean();

    return res.json(
      auditTrail.map((item) => ({
        key: item.txId,
        record: {
          action: item.action,
          timestamp: item.createdAt,
          status: item.status,
          details: item.metadata
        }
      }))
    );
  } catch (error) {
    return res.json([
      {
        key: "OFFCHAIN_AUDIT_PLACEHOLDER",
        record: {
          action: "audit-unavailable",
          timestamp: new Date().toISOString(),
          details: { warning: error.message }
        }
      }
    ]);
  }
});

module.exports = router;
