const crypto = require("crypto");
const Counter = require("../models/Counter");
const LedgerEntry = require("../models/LedgerEntry");

async function nextBlockNumber() {
  const counter = await Counter.findByIdAndUpdate(
    "ledgerBlock",
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return counter.seq;
}

function buildFakeHash(payload) {
  const raw = JSON.stringify(payload);
  return `0x${crypto.createHash("sha256").update(raw).digest("hex")}`;
}

function newTxId() {
  return `TX-${crypto.randomUUID().replace(/-/g, "").slice(0, 20).toUpperCase()}`;
}

async function addLedgerEntry({ role, userId, userName, action, resourceType, resourceId, metadata }) {
  const blockNumber = await nextBlockNumber();
  const txId = newTxId();
  const timestamp = new Date().toISOString();

  const fakeHash = buildFakeHash({
    txId,
    blockNumber,
    timestamp,
    role,
    userId,
    action,
    resourceType,
    resourceId,
    metadata
  });

  return LedgerEntry.create({
    txId,
    blockNumber,
    role,
    userId,
    userName,
    action,
    resourceType,
    resourceId,
    fakeHash,
    status: "confirmed",
    metadata
  });
}

async function ledgerSummary() {
  const totalTransactions = await LedgerEntry.countDocuments();
  const latest = await LedgerEntry.findOne().sort({ blockNumber: -1 });
  const byRole = await LedgerEntry.aggregate([
    { $group: { _id: "$role", count: { $sum: 1 } } },
    { $sort: { count: -1 } }
  ]);

  const timeline = await LedgerEntry.find(
    {},
    "txId blockNumber role userName action status createdAt"
  )
    .sort({ blockNumber: -1 })
    .limit(12)
    .lean();

  return {
    totalTransactions,
    latestBlockNumber: latest?.blockNumber || 0,
    byRole,
    timeline
  };
}

module.exports = {
  addLedgerEntry,
  ledgerSummary
};
