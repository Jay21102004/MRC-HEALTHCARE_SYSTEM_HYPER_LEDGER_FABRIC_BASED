import { useState } from "react";

export default function PatientPortal({ users, consents, records, claims, onGrantConsent, onRevokeConsent, onSubmitClaim, onLoadAudit, onRunSampleWorkflow }) {
  const [consentForm, setConsentForm] = useState({ granteeId: "", scope: "doctor", permissions: "read" });
  const [claimForm, setClaimForm] = useState({ insurerId: "", amount: "", notes: "", recordIdsCsv: "" });
  const [audit, setAudit] = useState([]);

  const grantees = users.filter((u) => u.role !== "patient");
  const insurers = users.filter((u) => u.role === "insurance");

  return (
    <div className="portal-grid">
      <section className="card">
        <h2>Consent Manager</h2>
        <form onSubmit={(e) => {
          e.preventDefault();
          onGrantConsent({
            ...consentForm,
            permissions: [consentForm.permissions]
          });
        }}>
          <select value={consentForm.granteeId} onChange={(e) => setConsentForm({ ...consentForm, granteeId: e.target.value })} required>
            <option value="">Select grantee</option>
            {grantees.map((u) => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
          </select>
          <select value={consentForm.scope} onChange={(e) => setConsentForm({ ...consentForm, scope: e.target.value })}>
            <option value="doctor">doctor</option>
            <option value="lab">lab</option>
            <option value="pharmacy">pharmacy</option>
            <option value="insurance">insurance</option>
          </select>
          <button type="submit">Grant consent</button>
        </form>
        <div className="inline-actions">
          <button type="button" onClick={onRunSampleWorkflow}>Run Sample Workflow</button>
        </div>
        <ul>
          {consents.map((c) => (
            <li key={c._id}>
              {c.granteeId?.name} - {c.active ? "active" : "revoked"}
              {c.active && <button onClick={() => onRevokeConsent(c._id)}>Revoke</button>}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Records</h2>
        <ul>
          {(records?.offChain || []).map((r) => (
            <li key={r._id}>{r.title} [{r.type}] <span className="badge confirmed">Confirmed</span></li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Insurance Claims</h2>
        <form onSubmit={(e) => {
          e.preventDefault();
          onSubmitClaim({
            insurerId: claimForm.insurerId,
            amount: Number(claimForm.amount),
            notes: claimForm.notes,
            recordIds: claimForm.recordIdsCsv.split(",").map((x) => x.trim()).filter(Boolean)
          });
        }}>
          <select value={claimForm.insurerId} onChange={(e) => setClaimForm({ ...claimForm, insurerId: e.target.value })} required>
            <option value="">Select insurer</option>
            {insurers.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
          </select>
          <input type="number" placeholder="Amount" value={claimForm.amount} onChange={(e) => setClaimForm({ ...claimForm, amount: e.target.value })} required />
          <textarea placeholder="Notes" value={claimForm.notes} onChange={(e) => setClaimForm({ ...claimForm, notes: e.target.value })} />
          <button type="submit">Submit claim</button>
        </form>
        <ul>
          {(claims?.offChain || []).map((c) => <li key={c._id}>{c.status} - ${c.amount} <span className="badge confirmed">Logged</span></li>)}
        </ul>
      </section>

      <section className="card">
        <h2>Audit Trail</h2>
        <button onClick={async () => setAudit(await onLoadAudit())}>Load audit</button>
        <ul>
          {audit.map((a) => <li key={a.key}>{a.record.action} - {a.record.timestamp}</li>)}
        </ul>
      </section>
    </div>
  );
}
