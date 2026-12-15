import { Outlet, useNavigate } from 'react-router-dom';

import { LogOut } from 'lucide-react'; // Make sure to import this
import { useAuth } from '../context/AuthContext';
import { Sidebar } from './Sidebar';
import { RemarksPanelProvider } from '../context/RemarksPanelContext';

export function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <RemarksPanelProvider>
    <div className="app-layout">
      <Sidebar />
      
      <div className="app-content-wrapper">
        {/* Topbar */}
        <header className="app-topbar">
          {/* Search input is currently hidden here */}
          
          <div className="topbar-user">
            <span className="user-text">
              Signed in as <strong>{user?.username || 'Recruitment'}</strong>
            </span>
            <div className="user-avatar">
              {user?.username?.substring(0, 2).toUpperCase() || 'RC'}
            </div>
            
            {/* Dedicated Logout Button */}
            <button 
              className="logout-btn" 
              onClick={handleLogout} 
              title="Log out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </header>

        {/* Breadcrumb Area */}
        <div className="app-breadcrumb">
          HRIS / Onboarding / <span className="text-dark">Applicant Tracker</span>
        </div>

        {/* Main Content */}
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
    </RemarksPanelProvider>
  );
}