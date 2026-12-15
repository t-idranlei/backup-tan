import { NavLink } from 'react-router-dom';
import { Briefcase, FilePlus, FilePlus2, FileCheck2 } from 'lucide-react';

export function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-section">
        <p className="sidebar-label">Employee Master</p>
        <NavLink 
          to="/positions" 
          className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
        >
          <Briefcase size={18} />
          <span>Position catalog</span>
        </NavLink>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">Onboarding</p>
        
        {/* Idinagdag ang 'end' prop para exact match lang */}
        <NavLink 
          to="/jds" 
          className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
          end
        >
          <FilePlus size={18} />
          <span>Create JD</span>
        </NavLink>

        <NavLink 
          to="/mrfs/new" 
          className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
          end
        >
          <FilePlus2 size={18} />
          <span>Create MRF</span>
        </NavLink>

        <NavLink 
          to="/mrfs" 
          className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
          end
        >
          <FileCheck2 size={18} />
          <span>Approve MRF</span>
        </NavLink>
      </div>
    </aside>
  );
}