import { NavLink } from "react-router-dom";

export default function PortalLayout({ profile, onLogout, children }) {
  const routeMap = {
    patient: "/portal/patient",
    doctor: "/portal/doctor",
    lab: "/portal/lab",
    pharmacy: "/portal/pharmacy",
    insurance: "/portal/insurance"
  };

  return (
    <div className="portal-shell">
      <aside className="sidebar">
        <h1>MRC</h1>
        <p>{profile.name}</p>
        <span>{profile.role}</span>
        <nav>
          <NavLink to={routeMap[profile.role]}>Dashboard</NavLink>
          <NavLink to="/portal/ledger">Ledger</NavLink>
        </nav>
        <button className="danger" onClick={onLogout}>Logout</button>
      </aside>
      <main className="portal-content">{children}</main>
    </div>
  );
}
