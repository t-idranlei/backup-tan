import { FileText, Briefcase, ClipboardList } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { useAuth } from '../hooks/useAuth';

export function Dashboard() {
  const { user } = useAuth();

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <p className="label-uppercase">Dashboard</p>
          <h1>Good day, {user?.name.split(' ')[0]}</h1>
          <p className="text-muted mt-1">
            Welcome to EquiSource. Select a module from the sidebar to begin.
          </p>
        </div>
      </div>

      <div className="stat-grid mt-6">
        <div className="stat-tile">
          <div className="stat-tile-icon">
            <ClipboardList size={24} />
          </div>
          <div>
            <div className="stat-tile-value">0</div>
            <div className="stat-tile-label">Open MRFs</div>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-icon">
            <FileText size={24} />
          </div>
          <div>
            <div className="stat-tile-value">0</div>
            <div className="stat-tile-label">Pending JDs</div>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-icon">
            <Briefcase size={24} />
          </div>
          <div>
            <div className="stat-tile-value">0</div>
            <div className="stat-tile-label">Active Positions</div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}