const express = require("express");
const User = require("../models/User");
const Claim = require("../models/Claim");
const Consent = require("../models/Consent");
const MedicalRecord = require("../models/MedicalRecord");
const { authRequired } = require("../middleware/auth");
const { addLedgerEntry } = require("../services/ledgerService");

const router = express.Router();

async function roleUser(role) {
  return User.findOne({ role }).sort({ createdAt: 1 });
}

router.post("/sample", authRequired, async (_req, res) => {
  try {
    const patient = await roleUser("patient");
    const doctor = await roleUser("doctor");
    const lab = await roleUser("lab");
    const pharmacy = await roleUser("pharmacy");
    const insurance = await roleUser("insurance");

    if (!patient || !doctor || !lab || !pharmacy || !insurance) {
      return res.status(400).json({ message: "Demo users are required to run sample workflow" });
    }

    const consent = await Consent.create({
      patientId: patient._id,
      granteeId: doctor._id,
      permissions: ["read", "write"],
      active: true
    });

    const prescription = await MedicalRecord.create({
      patientId: patient._id,
      createdBy: doctor._id,
      type: "prescription",
      title: "Prescription - Metformin",
      content: "Metformin 500mg twice daily after meals",
      blockchainTxId: "SIM-PRESCRIPTION"
    });

    const report = await MedicalRecord.create({
      patientId: patient._id,
      createdBy: lab._id,
      type: "lab-report",
      title: "CBC Report",
      content: "Hemoglobin stable, no critical anomaly",
      blockchainTxId: "SIM-LAB"
    });

    const dispense = await MedicalRecord.create({
      patientId: patient._id,
      createdBy: pharmacy._id,
      type: "pharmacy-update",
      title: "Dispensed Metformin",
      content: "Dispensed 30-day dose",
      blockchainTxId: "SIM-PHARMACY"
    });

    const claim = await Claim.create({
      patientId: patient._id,
      insurerId: insurance._id,
      recordIds: [prescription._id, report._id, dispense._id],
      amount: 180,
      notes: "Mini-project workflow sample",
      status: "approved"
    });

    const entries = [];
    entries.push(
      await addLedgerEntry({
        role: "patient",
        userId: patient._id,
        userName: patient.name,
        action: "Patient granted consent",
        resourceType: "consent",
        resourceId: consent._id.toString(),
        metadata: { grantee: doctor.name }
      })
    );
    entries.push(
      await addLedgerEntry({
        role: "doctor",
        userId: doctor._id,
        userName: doctor.name,
        action: "Doctor uploaded prescription",
        resourceType: "medical-record",
        resourceId: prescription._id.toString(),
        metadata: { patient: patient.name }
      })
    );
    entries.push(
      await addLedgerEntry({
        role: "lab",
        userId: lab._id,
        userName: lab.name,
        action: "Lab uploaded report",
        resourceType: "medical-record",
        resourceId: report._id.toString(),
        metadata: { patient: patient.name }
      })
    );
    entries.push(
      await addLedgerEntry({
        role: "pharmacy",
        userId: pharmacy._id,
        userName: pharmacy.name,
        action: "Pharmacy dispensed medicine",
        resourceType: "medical-record",
        resourceId: dispense._id.toString(),
        metadata: { patient: patient.name }
      })
    );
    entries.push(
      await addLedgerEntry({
        role: "insurance",
        userId: insurance._id,
        userName: insurance.name,
        action: "Insurance approved claim",
        resourceType: "claim",
        resourceId: claim._id.toString(),
        metadata: { amount: claim.amount }
      })
    );

    return res.status(201).json({
      message: "Sample workflow generated",
      transactionCount: entries.length,
      claimId: claim._id
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
