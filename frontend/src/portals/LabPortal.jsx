import { useState } from "react";

export default function LabPortal({ users, onCreateRecord, records, onLoadRecords }) {
  const [form, setForm] = useState({ patientId: "", title: "", content: "", type: "lab-report" });
  const [viewPatientId, setViewPatientId] = useState("");
  const patients = users.filter((u) => u.role === "patient");

  return (
    <div className="portal-grid">
      <section className="card">
        <h2>Upload Lab Report</h2>
        <form onSubmit={(e) => { e.preventDefault(); onCreateRecord(form); }}>
          <select value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })} required>
            <option value="">Select patient</option>
            {patients.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <input placeholder="Report title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <textarea placeholder="Findings" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
          <button type="submit">Save Lab Report</button>
        </form>
      </section>

      <section className="card">
        <h2>Patient Reports</h2>
        <form onSubmit={(e) => { e.preventDefault(); onLoadRecords(viewPatientId); }}>
          <select value={viewPatientId} onChange={(e) => setViewPatientId(e.target.value)} required>
            <option value="">Select patient</option>
            {patients.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
          </select>
          <button type="submit">Load</button>
        </form>
        <ul>
          {(records?.offChain || []).map((r) => <li key={r._id}>{r.title}</li>)}
        </ul>
      </section>
    </div>
  );
}
