import { useState } from "react";

export default function PharmacyPortal({ users, onCreateRecord, records, onLoadRecords }) {
  const [form, setForm] = useState({ patientId: "", title: "", content: "", type: "pharmacy-update" });
  const [viewPatientId, setViewPatientId] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const patients = users.filter((u) => u.role === "patient");
  const offChainRecords = records?.offChain || [];
  const onChainRecords = records?.onChain || [];
  const prescriptions = offChainRecords.filter((r) => r.type === "prescription");
  const dispenses = offChainRecords.filter((r) => r.type === "pharmacy-update");

  return (
    <div className="portal-grid">
      <section className="card">
        <h2>Dispense Medicine</h2>
        <form onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          setMessage("");
          try {
            await onCreateRecord(form);
            setMessage("Dispense record submitted successfully.");
          } catch (err) {
            setError(err.message || "Unable to record dispense");
          }
        }}>
          <select value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} required>
            <option value="">Select patient</option>
            {patients.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <input placeholder="Medicine details" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <textarea placeholder="Bill and quantity" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
          <button type="submit">Dispense Medicine</button>
        </form>
        {message && <p className="success-text">{message}</p>}
        {error && <p className="error-text">{error}</p>}
      </section>

      <section className="card">
        <h2>View Prescription</h2>
        <form onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          setMessage("");
          try {
            await onLoadRecords(viewPatientId);
          } catch (err) {
            setError(err.message || "Unable to load prescription history");
          }
        }}>
          <select value={viewPatientId} onChange={(e) => setViewPatientId(e.target.value)} required>
            <option value="">Select patient</option>
            {patients.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <button type="submit">View prescription</button>
        </form>

        <h3>Prescription List</h3>
        <ul>
          {prescriptions.map((r) => (
            <li key={r._id}>
              {r.title} | {new Date(r.createdAt).toLocaleDateString()} | {r.createdBy?.name || "doctor"}
            </li>
          ))}
          {!prescriptions.length && <li>No prescriptions found.</li>}
        </ul>

        <h3>Dispense History</h3>
        <ul>
          {dispenses.map((r) => (
            <li key={r._id}>
              {r.title} | {new Date(r.createdAt).toLocaleDateString()} | {r.content}
            </li>
          ))}
          {!dispenses.length && <li>No dispense records found.</li>}
        </ul>

        <h3>On-Chain Prescription/Dispense Events</h3>
        <ul>
          {onChainRecords.map((entry) => (
            <li key={entry.key}>
              {entry.record?.recordType || "record"} | {entry.record?.createdAt || "n/a"} | {entry.record?.metadata?.title || "untitled"}
            </li>
          ))}
          {!onChainRecords.length && <li>No on-chain events available.</li>}
        </ul>
        {error && <p className="error-text">{error}</p>}
      </section>
    </div>
  );
}
