const { Contract } = require("fabric-contract-api");

class MRCContract extends Contract {
  async registerPatient(ctx, patientId, name, dob, profileHash) {
    await this.assertNotExists(ctx, patientId);
    const txTimestamp = this.getTxTimestamp(ctx);
    const patient = {
      docType: "patient",
      patientId,
      name,
      dob,
      profileHash,
      createdAt: txTimestamp,
      createdBy: this.getClientIdentity(ctx)
    };
    await this.putState(ctx, patientId, patient);
    await this.writeAudit(ctx, "registerPatient", patientId, patientId, {});
    return JSON.stringify(patient);
  }

  async registerDoctor(ctx, doctorId, name, specialization, profileHash) {
    await this.assertNotExists(ctx, doctorId);
    const txTimestamp = this.getTxTimestamp(ctx);
    const doctor = {
      docType: "doctor",
      doctorId,
      name,
      specialization,
      profileHash,
      createdAt: txTimestamp,
      createdBy: this.getClientIdentity(ctx)
    };
    await this.putState(ctx, doctorId, doctor);
    await this.writeAudit(ctx, "registerDoctor", doctorId, doctorId, {});
    return JSON.stringify(doctor);
  }

  async grantConsent(ctx, consentId, patientId, granteeId, scope, expiresAt) {
    await this.assertNotExists(ctx, consentId);
    const consent = {
      docType: "consent",
      consentId,
      patientId,
      granteeId,
      scope,
      active: true,
      expiresAt,
      createdAt: this.getTxTimestamp(ctx),
      createdBy: this.getClientIdentity(ctx)
    };
    await this.putState(ctx, consentId, consent);
    await this.writeAudit(ctx, "grantConsent", patientId, consentId, { granteeId, scope });
    return JSON.stringify(consent);
  }

  async revokeConsent(ctx, consentId, patientId) {
    const consent = await this.getStateAsObject(ctx, consentId);
    if (consent.patientId !== patientId) {
      throw new Error("Only consent owner can revoke this consent");
    }
    consent.active = false;
    consent.revokedAt = this.getTxTimestamp(ctx);
    consent.revokedBy = this.getClientIdentity(ctx);
    await this.putState(ctx, consentId, consent);
    await this.writeAudit(ctx, "revokeConsent", patientId, consentId, {});
    return JSON.stringify(consent);
  }

  async createPrescription(ctx, recordId, patientId, doctorId, fileHash, metadataJson) {
    await this.assertAccess(ctx, patientId, doctorId, "doctor");
    const record = {
      docType: "record",
      recordType: "prescription",
      recordId,
      patientId,
      actorId: doctorId,
      actorRole: "doctor",
      fileHash,
      metadata: JSON.parse(metadataJson || "{}"),
      createdAt: this.getTxTimestamp(ctx),
      txId: ctx.stub.getTxID()
    };
    await this.putState(ctx, recordId, record);
    await this.writeAudit(ctx, "createPrescription", patientId, recordId, { actorId: doctorId });
    return JSON.stringify(record);
  }

  async uploadLabReport(ctx, recordId, patientId, labId, fileHash, metadataJson) {
    await this.assertAccess(ctx, patientId, labId, "lab");
    const record = {
      docType: "record",
      recordType: "lab-report",
      recordId,
      patientId,
      actorId: labId,
      actorRole: "lab",
      fileHash,
      metadata: JSON.parse(metadataJson || "{}"),
      createdAt: this.getTxTimestamp(ctx),
      txId: ctx.stub.getTxID()
    };
    await this.putState(ctx, recordId, record);
    await this.writeAudit(ctx, "uploadLabReport", patientId, recordId, { actorId: labId });
    return JSON.stringify(record);
  }

  async dispenseMedicine(ctx, recordId, patientId, pharmacyId, fileHash, metadataJson) {
    await this.assertAccess(ctx, patientId, pharmacyId, "pharmacy");
    const record = {
      docType: "record",
      recordType: "dispense",
      recordId,
      patientId,
      actorId: pharmacyId,
      actorRole: "pharmacy",
      fileHash,
      metadata: JSON.parse(metadataJson || "{}"),
      createdAt: this.getTxTimestamp(ctx),
      txId: ctx.stub.getTxID()
    };
    await this.putState(ctx, recordId, record);
    await this.writeAudit(ctx, "dispenseMedicine", patientId, recordId, { actorId: pharmacyId });
    return JSON.stringify(record);
  }

  async submitClaim(ctx, claimId, patientId, insurerId, amount, metadataJson) {
    await this.assertNotExists(ctx, claimId);
    const claim = {
      docType: "claim",
      claimId,
      patientId,
      insurerId,
      amount: Number(amount),
      metadata: JSON.parse(metadataJson || "{}"),
      status: "submitted",
      createdAt: this.getTxTimestamp(ctx),
      createdBy: this.getClientIdentity(ctx)
    };
    await this.putState(ctx, claimId, claim);
    await this.writeAudit(ctx, "submitClaim", patientId, claimId, { insurerId, amount: claim.amount });
    return JSON.stringify(claim);
  }

  async approveClaim(ctx, claimId, insurerId, decisionNotes) {
    return this.updateClaimStatus(ctx, claimId, insurerId, "approved", decisionNotes);
  }

  async rejectClaim(ctx, claimId, insurerId, decisionNotes) {
    return this.updateClaimStatus(ctx, claimId, insurerId, "rejected", decisionNotes);
  }

  async getPatientRecords(ctx, patientId) {
    const query = {
      selector: {
        docType: "record",
        patientId
      },
      sort: [{ createdAt: "desc" }]
    };
    return this.queryByString(ctx, query);
  }

  async getClaimHistory(ctx, patientId) {
    const query = {
      selector: {
        docType: "claim",
        patientId
      },
      sort: [{ createdAt: "desc" }]
    };
    return this.queryByString(ctx, query);
  }

  async getAuditTrail(ctx, patientId) {
    const query = {
      selector: {
        docType: "audit",
        patientId
      },
      sort: [{ timestamp: "desc" }]
    };
    return this.queryByString(ctx, query);
  }

  async findPendingClaims(ctx) {
    return this.queryByString(ctx, {
      selector: { docType: "claim", status: "submitted" },
      sort: [{ createdAt: "desc" }]
    });
  }

  async findPrescriptionsByDoctor(ctx, doctorId) {
    return this.queryByString(ctx, {
      selector: { docType: "record", recordType: "prescription", actorId: doctorId },
      sort: [{ createdAt: "desc" }]
    });
  }

  async findRecordsByDateRange(ctx, patientId, fromDate, toDate) {
    return this.queryByString(ctx, {
      selector: {
        docType: "record",
        patientId,
        createdAt: {
          "$gte": fromDate,
          "$lte": toDate
        }
      },
      sort: [{ createdAt: "desc" }]
    });
  }

  async updateClaimStatus(ctx, claimId, insurerId, status, decisionNotes) {
    const claim = await this.getStateAsObject(ctx, claimId);
    if (claim.insurerId !== insurerId) {
      throw new Error("Claim can only be updated by the assigned insurer");
    }
    claim.status = status;
    claim.decisionNotes = decisionNotes;
    claim.updatedAt = this.getTxTimestamp(ctx);
    claim.updatedBy = this.getClientIdentity(ctx);
    await this.putState(ctx, claimId, claim);
    await this.writeAudit(ctx, "updateClaimStatus", claim.patientId, claimId, { insurerId, status });
    return JSON.stringify(claim);
  }

  async assertAccess(ctx, patientId, granteeId, requiredScope) {
    const query = {
      selector: {
        docType: "consent",
        patientId,
        granteeId,
        active: true,
        scope: requiredScope
      }
    };
    const results = JSON.parse(await this.queryByString(ctx, query));
    if (!results.length) {
      throw new Error(`No active ${requiredScope} consent for ${granteeId}`);
    }

    const consent = results[0].record;
    if (consent.expiresAt && consent.expiresAt < this.getTxTimestamp(ctx)) {
      throw new Error("Consent has expired");
    }
  }

  async writeAudit(ctx, action, patientId, subjectId, details) {
    const txId = ctx.stub.getTxID();
    const audit = {
      docType: "audit",
      auditId: `AUDIT_${txId}`,
      action,
      patientId,
      subjectId,
      actor: this.getClientIdentity(ctx),
      timestamp: this.getTxTimestamp(ctx),
      txId,
      details
    };
    await this.putState(ctx, audit.auditId, audit);
  }

  async queryByString(ctx, query) {
    const iterator = await ctx.stub.getQueryResult(JSON.stringify(query));
    const results = [];
    for await (const item of iterator) {
      const value = JSON.parse(item.value.toString("utf8"));
      results.push({ key: item.key, record: value });
    }
    return JSON.stringify(results);
  }

  async assertNotExists(ctx, id) {
    if (await this.assetExists(ctx, id)) {
      throw new Error(`Asset ${id} already exists`);
    }
  }

  async getStateAsObject(ctx, id) {
    const raw = await ctx.stub.getState(id);
    if (!raw || raw.length === 0) {
      throw new Error(`Asset ${id} not found`);
    }
    return JSON.parse(raw.toString());
  }

  async putState(ctx, id, payload) {
    await ctx.stub.putState(id, Buffer.from(JSON.stringify(payload)));
  }

  getTxTimestamp(ctx) {
    const timestamp = ctx.stub.getTxTimestamp();
    return new Date(timestamp.seconds.low * 1000).toISOString();
  }

  getClientIdentity(ctx) {
    return ctx.clientIdentity.getID();
  }

  async assetExists(ctx, id) {
    const raw = await ctx.stub.getState(id);
    return !!raw && raw.length > 0;
  }
}

module.exports = MRCContract;
