import { NavLink } from "react-router-dom";
import { Inbox, UserPlus, Upload, ClipboardList } from "lucide-react";

export function Sidebar() {
  return (
    <aside className="app-sidebar">
      {/* Logo Area */}
      <div className="sidebar-brand">
        <span className="brand-mark">E</span>
        <span className="brand-text">EquiTrack - ATS</span>
      </div>

      <div className="sidebar-scroll">
        <div className="sidebar-section">
          <NavLink
            to="/mrfs"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "is-active" : ""}`
            }
          >
            <Inbox size={18} />
            <span>Open MRFs</span>
          </NavLink>

          <NavLink
            to="/pool"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "is-active" : ""}`
            }
          >
            <UserPlus size={18} />
            <span>Pool an applicant</span>
          </NavLink>

          <NavLink
            to="/import"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "is-active" : ""}`
            }
          >
            <Upload size={18} />
            <span>Import from a file</span>
          </NavLink>

          <NavLink
            to="/dashboard"
            className={({ isActive }) =>
              `sidebar-link ${isActive ? "is-active" : ""}`
            }
          >
            <ClipboardList size={18} />
            <span>Endorsed 201 status</span>
          </NavLink>
        </div>
      </div>
    </aside>
  );
}
