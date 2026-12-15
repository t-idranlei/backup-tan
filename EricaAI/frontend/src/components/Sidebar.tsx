import { CpuAi } from "lucide-react";
import { NavLink } from "react-router-dom";

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand-container">
        <div className="sidebar-brand">
          <div className="sidebar-logo" aria-hidden="true">
            <CpuAi size={22} strokeWidth={1.75} />
          </div>
          <div className="sidebar-title">Erica AI</div>
        </div>
        <div className="sidebar-tagline">
          EquiServe Registry of Invoices for Claims Automation
        </div>
      </div>
      <nav aria-label="Main">
        <div className="sidebar-section">Registration and Scanning</div>
        <NavLink
          to="/scan-batches"
          className={({ isActive }) =>
            isActive ? "sidebar-link active" : "sidebar-link"
          }
        >
          Scan batches
        </NavLink>
        <NavLink
          to="/soa-review"
          className={({ isActive }) =>
            isActive ? "sidebar-link active" : "sidebar-link"
          }
        >
          SOA review
        </NavLink>
      </nav>
    </aside>
  );
}
