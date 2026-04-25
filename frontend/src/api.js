const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

async function request(path, { method = "GET", token, body } = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Request failed");
  }
  return data;
}

export const api = {
  register: (payload) => request("/auth/register", { method: "POST", body: payload }),
  login: (payload) => request("/auth/login", { method: "POST", body: payload }),
  refresh: (payload) => request("/auth/refresh", { method: "POST", body: payload }),
  users: (token) => request("/auth/users", { token }),
  createConsent: (token, payload) => request("/consents", { method: "POST", token, body: payload }),
  listConsents: (token) => request("/consents/my", { token }),
  revokeConsent: (token, id) => request(`/consents/${id}/revoke`, { method: "PATCH", token }),
  createRecord: (token, payload) => request("/records", { method: "POST", token, body: payload }),
  listPatientRecords: (token, patientId) => request(`/records/patient/${patientId}`, { token }),
  createClaim: (token, payload) => request("/claims", { method: "POST", token, body: payload }),
  listClaims: (token) => request("/claims/my", { token }),
  updateClaimStatus: (token, id, payload) => request(`/claims/${id}/status`, { method: "PATCH", token, body: payload }),
  getAuditTrail: (token, patientId) => request(`/audit/patient/${patientId}`, { token }),
  addLedgerLog: (token, payload) => request("/ledger", { method: "POST", token, body: payload }),
  getLedgerLogs: (token, limit = 100) => request(`/ledger?limit=${limit}`, { token }),
  getLedgerSummary: (token) => request("/ledger/summary", { token }),
  runSampleWorkflow: (token) => request("/workflows/sample", { method: "POST", token })
};
