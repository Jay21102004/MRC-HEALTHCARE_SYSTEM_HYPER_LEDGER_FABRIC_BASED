export default function InsurancePortal({ claims, onUpdateClaimStatus }) {
  return (
    <div className="portal-grid">
      <section className="card wide">
        <h2>Approve / Reject Claims</h2>
        <ul>
          {(claims?.offChain || []).map((c) => (
            <li key={c._id}>
              {c.patientId?.name || "patient"} - ${c.amount} - {c.status} <span className="badge confirmed">Tracked</span>
              <div className="inline-actions">
                <button onClick={() => onUpdateClaimStatus(c._id, "under-review")}>Under review</button>
                <button onClick={() => onUpdateClaimStatus(c._id, "approved")}>Approve</button>
                <button onClick={() => onUpdateClaimStatus(c._id, "rejected")}>Reject</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
