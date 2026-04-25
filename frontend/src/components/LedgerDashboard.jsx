import { useMemo } from "react";

function formatDate(value) {
  return new Date(value).toLocaleString();
}

export default function LedgerDashboard({ logs, summary, onRunSampleWorkflow }) {
  const roleBreakdown = useMemo(() => summary?.byRole || [], [summary]);
  const maxRoleCount = Math.max(1, ...roleBreakdown.map((item) => item.count));

  return (
    <div className="portal-grid">
      <section className="card metrics-card">
        <h2>Total Transactions</h2>
        <p className="metric-value">{summary?.totalTransactions || 0}</p>
      </section>

      <section className="card metrics-card">
        <h2>Latest Block Number</h2>
        <p className="metric-value">{summary?.latestBlockNumber || 0}</p>
      </section>

      <section className="card wide">
        <div className="section-header">
          <h2>Role Activity (Chart)</h2>
          <button onClick={onRunSampleWorkflow}>Run Sample Workflow</button>
        </div>
        <div className="role-chart">
          {roleBreakdown.map((item) => (
            <div className="role-bar" key={item._id}>
              <span>{item._id}</span>
              <div className="role-bar-track">
                <div className="role-bar-fill" style={{ width: `${(item.count / maxRoleCount) * 100}%` }} />
              </div>
              <strong>{item.count}</strong>
            </div>
          ))}
          {!roleBreakdown.length && <p>No role activity yet.</p>}
        </div>
      </section>

      <section className="card wide">
        <h2>Ledger Transactions</h2>
        <div className="table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>TXID</th>
                <th>Block</th>
                <th>User Role</th>
                <th>Action</th>
                <th>Time</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.txId}>
                  <td className="mono">{log.txId}</td>
                  <td>{log.blockNumber}</td>
                  <td>{log.role}</td>
                  <td>{log.action}</td>
                  <td>{formatDate(log.createdAt)}</td>
                  <td><span className="badge confirmed">Confirmed</span></td>
                </tr>
              ))}
              {!logs.length && (
                <tr>
                  <td colSpan="6">No transactions recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card wide">
        <h2>Activity Timeline</h2>
        <div className="timeline">
          {(summary?.timeline || []).map((item) => (
            <article className="timeline-item" key={item.txId}>
              <div>
                <strong>Block #{item.blockNumber}</strong> - {item.action}
              </div>
              <small>{item.userName} ({item.role})</small>
              <small>{formatDate(item.createdAt)}</small>
            </article>
          ))}
          {!summary?.timeline?.length && <p>No recent activity.</p>}
        </div>
      </section>
    </div>
  );
}
