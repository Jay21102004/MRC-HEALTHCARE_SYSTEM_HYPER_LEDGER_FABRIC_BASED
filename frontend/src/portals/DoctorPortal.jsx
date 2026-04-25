import { useState } from "react";

export default function DoctorPortal({ users, onCreateRecord, records, onLoadRecords }) {
  const [recordForm, setRecordForm] = useState({ patientId: "", title: "", content: "", type: "prescription" });
  const [viewPatientId, setViewPatientId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const patients = users.filter((u) => u.role === "patient");
  const patientNameById = Object.fromEntries(patients.map((p) => [p._id, p.name]));
  const offChainRecords = records?.offChain || [];
  const onChainRecords = records?.onChain || [];

  return (
    <div className="portal-grid">
      <section className="card">
        <h2>Create Prescription</h2>
        <form onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          setMessage("");
          try {
            await onCreateRecord({ ...recordForm, type: "prescription" });
            setMessage("Prescription submitted successfully.");
          } catch (err) {
            setError(err.message || "Unable to submit prescription");
          }
        }}>
          <select value={recordForm.patientId} onChange={(e) => setRecordForm({ ...recordForm, patientId: e.target.value })} required>
            <option value="">Select patient</option>
            {patients.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <input placeholder="Title" value={recordForm.title} onChange={(e) => setRecordForm({ ...recordForm, title: e.target.value })} required />
          <textarea placeholder="Prescription detail" value={recordForm.content} onChange={(e) => setRecordForm({ ...recordForm, content: e.target.value })} required />
          <button type="submit">Save Prescription</button>
        </form>
        {message && <p className="success-text">{message}</p>}
        {error && <p className="error-text">{error}</p>}
      </section>

      <section className="card">
        <h2>Authorized Patient Records</h2>
        <form onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          setMessage("");
          try {
            await onLoadRecords(viewPatientId);
          } catch (err) {
            setError(err.message || "Unable to load records");
          }
        }}>
          <select value={viewPatientId} onChange={(e) => setViewPatientId(e.target.value)} required>
            <option value="">Select patient</option>
            {patients.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <button type="submit">Load records</button>
        </form>

        <div className="record-stack">
          {offChainRecords.map((r) => (
            <article className="record-item" key={r._id}>
              <h3>{r.title}</h3>
              <p><strong>Patient:</strong> {patientNameById[r.patientId] || "N/A"}</p>
              <p><strong>Type:</strong> {r.type}</p>
              <p><strong>Created By:</strong> {r.createdBy?.name || "Unknown"} ({r.createdBy?.role || "n/a"})</p>
              <p><strong>Date:</strong> {new Date(r.createdAt).toLocaleString()}</p>
              <p><strong>Content:</strong> {r.content}</p>
              <p><strong>Chain Ref:</strong> {r.blockchainTxId || "pending"}</p>
            </article>
          ))}
          {!offChainRecords.length && <p>No records found.</p>}
        </div>

        <h3>On-Chain Ledger Snapshot</h3>
        <ul>
          {onChainRecords.map((entry) => (
            <li key={entry.key}>
              {entry.record?.recordType || "record"} | {entry.record?.patientId || "n/a"} | {entry.record?.createdAt || "n/a"}
            </li>
          ))}
          {!onChainRecords.length && <li>No on-chain records available.</li>}
        </ul>
      </section>
    </div>
  );
}
