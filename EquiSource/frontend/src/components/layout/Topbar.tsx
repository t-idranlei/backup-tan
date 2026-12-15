import { Link } from 'react-router-dom';
import { LogOut, Menu } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export function TopBar() {
  const { user, logout } = useAuth();

  async function handleLogout() {
    await logout();
  }

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase()
    : 'U';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="topbar-menu-btn" aria-label="Toggle menu">
          <Menu size={20} />
        </button>
        
        {/* Brand is now a Link to /dashboard */}
        <Link to="/dashboard" className="topbar-brand">
          <img src="/equiserve-white-icon.jpg" alt="EquiServe" className="topbar-logo" />
          <span className="topbar-brand-name">EquiSource</span>
          <span className="topbar-brand-divider">/</span>
          <span className="topbar-brand-section">HRIS</span>
        </Link>
      </div>

      <div className="topbar-right">
        <div className="topbar-user">
          <span className="topbar-user-name">{user?.name}</span>
          <span className="topbar-user-role">{user?.position}</span>
        </div>
        <div className="avatar">{initials}</div>
        
        {/* Applied btn, btn-sm, and btn-danger-outline classes */}
        <button className="btn btn-sm btn-danger-outline topbar-logout" onClick={handleLogout}>
          <LogOut size={14} />
          <span>Sign out</span>
        </button>
      </div>
    </header>
  );
}