import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { api } from "./api";
import AuthScreen from "./components/AuthScreen";
import LedgerDashboard from "./components/LedgerDashboard";
import PortalLayout from "./components/PortalLayout";
import PatientPortal from "./portals/PatientPortal";
import DoctorPortal from "./portals/DoctorPortal";
import LabPortal from "./portals/LabPortal";
import PharmacyPortal from "./portals/PharmacyPortal";
import InsurancePortal from "./portals/InsurancePortal";

const roleRoute = {
  patient: "/portal/patient",
  doctor: "/portal/doctor",
  lab: "/portal/lab",
  pharmacy: "/portal/pharmacy",
  insurance: "/portal/insurance"
};

function AppInner() {
  const navigate = useNavigate();
  const [token, setToken] = useState(localStorage.getItem("mrc_access_token") || "");
  const [refreshToken, setRefreshToken] = useState(localStorage.getItem("mrc_refresh_token") || "");
  const [profile, setProfile] = useState(() => {
    const raw = localStorage.getItem("mrc_profile");
    return raw ? JSON.parse(raw) : null;
  });
  const [users, setUsers] = useState([]);
  const [consents, setConsents] = useState([]);
  const [records, setRecords] = useState({ offChain: [], onChain: [] });
  const [claims, setClaims] = useState({ offChain: [], onChain: [] });
  const [ledgerLogs, setLedgerLogs] = useState([]);
  const [ledgerSummary, setLedgerSummary] = useState({ totalTransactions: 0, latestBlockNumber: 0, byRole: [], timeline: [] });
  const [error, setError] = useState("");

  async function withAutoRefresh(work) {
    try {
      return await work(token);
    } catch (error) {
      if (!refreshToken) {
        throw error;
      }
      const refreshed = await api.refresh({ refreshToken });
      localStorage.setItem("mrc_access_token", refreshed.accessToken);
      setToken(refreshed.accessToken);
      return work(refreshed.accessToken);
    }
  }

  async function refreshAll() {
    if (!token || !profile) {
      return;
    }

    try {
      const allUsers = await withAutoRefresh((t) => api.users(t));
      setUsers(allUsers);
      const loadedConsents = await withAutoRefresh((t) => api.listConsents(t));
      setConsents(loadedConsents);
      const loadedClaims = await withAutoRefresh((t) => api.listClaims(t));
      setClaims(loadedClaims);

      const [logs, summary] = await Promise.all([
        withAutoRefresh((t) => api.getLedgerLogs(t, 120)),
        withAutoRefresh((t) => api.getLedgerSummary(t))
      ]);
      setLedgerLogs(logs);
      setLedgerSummary(summary);

      if (profile.role === "patient") {
        const loadedRecords = await withAutoRefresh((t) => api.listPatientRecords(t, profile.id));
        setRecords(loadedRecords);
      }
    } catch (e) {
      setError(e.message || "Load Failed");
    }
  }

  useEffect(() => {
    refreshAll();
  }, [token, profile?.id]);

  async function onRegister(form) {
    setError("");
    try {
      await api.register(form);
      alert("Registered. Please login.");
    } catch (e) {
      setError(e.message);
    }
  }

  async function onLogin(form) {
    setError("");
    try {
      const result = await api.login(form);
      const payload = JSON.parse(atob(result.accessToken.split(".")[1]));
      const userProfile = { id: payload.id, role: payload.role, name: payload.name, email: payload.email };
      localStorage.setItem("mrc_access_token", result.accessToken);
      localStorage.setItem("mrc_refresh_token", result.refreshToken);
      localStorage.setItem("mrc_profile", JSON.stringify(userProfile));
      setToken(result.accessToken);
      setRefreshToken(result.refreshToken);
      setProfile(userProfile);
      navigate(roleRoute[userProfile.role]);
    } catch (e) {
      setError(e.message);
    }
  }

  function onLogout() {
    localStorage.removeItem("mrc_access_token");
    localStorage.removeItem("mrc_refresh_token");
    localStorage.removeItem("mrc_profile");
    setToken("");
    setRefreshToken("");
    setProfile(null);
    navigate("/");
  }

  async function onGrantConsent(payload) {
    await withAutoRefresh((t) => api.createConsent(t, payload));
    await refreshAll();
  }

  async function onRevokeConsent(id) {
    await withAutoRefresh((t) => api.revokeConsent(t, id));
    await refreshAll();
  }

  async function onCreateRecord(payload) {
    await withAutoRefresh((t) => api.createRecord(t, payload));
    await refreshAll();
  }

  async function onLoadRecords(patientId) {
    const loaded = await withAutoRefresh((t) => api.listPatientRecords(t, patientId));
    setRecords(loaded);
  }

  async function onSubmitClaim(payload) {
    await withAutoRefresh((t) => api.createClaim(t, payload));
    await refreshAll();
  }

  async function onUpdateClaimStatus(id, status) {
    setError("");
    try {
      await withAutoRefresh((t) => api.updateClaimStatus(t, id, { status }));
      await refreshAll();
    } catch (e) {
      setError(e.message || "Load Failed");
    }
  }

  async function onLoadAudit() {
    if (!profile) {
      return [];
    }
    return withAutoRefresh((t) => api.getAuditTrail(t, profile.id));
  }

  async function onRunSampleWorkflow() {
    await withAutoRefresh((t) => api.runSampleWorkflow(t));
    await refreshAll();
  }

  if (!token || !profile) {
    return <AuthScreen onRegister={onRegister} onLogin={onLogin} error={error} />;
  }

  return (
    <PortalLayout profile={profile} onLogout={onLogout}>
      <Routes>
        <Route
          path="/portal/patient"
          element={profile.role === "patient"
            ? <PatientPortal users={users} consents={consents} records={records} claims={claims} onGrantConsent={onGrantConsent} onRevokeConsent={onRevokeConsent} onSubmitClaim={onSubmitClaim} onLoadAudit={onLoadAudit} onRunSampleWorkflow={onRunSampleWorkflow} />
            : <Navigate to={roleRoute[profile.role]} />}
        />
        <Route
          path="/portal/doctor"
          element={profile.role === "doctor"
            ? <DoctorPortal users={users} records={records} onCreateRecord={onCreateRecord} onLoadRecords={onLoadRecords} />
            : <Navigate to={roleRoute[profile.role]} />}
        />
        <Route
          path="/portal/lab"
          element={profile.role === "lab"
            ? <LabPortal users={users} records={records} onCreateRecord={onCreateRecord} onLoadRecords={onLoadRecords} />
            : <Navigate to={roleRoute[profile.role]} />}
        />
        <Route
          path="/portal/pharmacy"
          element={profile.role === "pharmacy"
            ? <PharmacyPortal users={users} records={records} onCreateRecord={onCreateRecord} onLoadRecords={onLoadRecords} />
            : <Navigate to={roleRoute[profile.role]} />}
        />
        <Route
          path="/portal/insurance"
          element={profile.role === "insurance"
            ? <InsurancePortal claims={claims} onUpdateClaimStatus={onUpdateClaimStatus} />
            : <Navigate to={roleRoute[profile.role]} />}
        />
        <Route
          path="/portal/ledger"
          element={
            <LedgerDashboard
              logs={ledgerLogs}
              summary={ledgerSummary}
              onRunSampleWorkflow={onRunSampleWorkflow}
            />
          }
        />
        <Route path="*" element={<Navigate to={roleRoute[profile.role]} />} />
      </Routes>
    </PortalLayout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/*" element={<AppInner />} />
      </Routes>
    </BrowserRouter>
  );
}
