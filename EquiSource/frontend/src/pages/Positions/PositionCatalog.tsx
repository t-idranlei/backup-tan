import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Plus,
  Search,
  Users,
  FileText,
  AlertCircle,
  Check,
  Pencil,
  Archive,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable, type Column } from '../../components/ui/DataTable';
import { isAxiosError } from 'axios';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { reportsToLabel } from '../../utils/jd';

interface Position {
  id: number;
  job_id: string;
  job_title: string;
  department_id: number;
  department?: { id: number; name: string; code: string };
  endorser?: string | null;
  immediate_supervisor?: string | null;
  business_unit: string | null;
  services: string | null;
  campaign: string | null;
  rank: string | null;
  pay_band: string | null;
  hiring_track: string | null;
  equipment_kit: string | null;
  quantity: number;
  is_active: boolean;
  jd_status: string;
}

// Mirrors getAccessLevel() in backend/src/utils/constants.js
const L4_POSITIONS = ['Manager', 'Senior Manager', 'Recruitment Head', 'SysAd'];

// An approved position that was later archived (soft-deleted)
const isArchived = (p: Position) => p.jd_status === 'Approved' && !p.is_active;

export function PositionCatalog() {
  const navigate = useNavigate();
  const [positions, setPositions] = useState<Position[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const { user } = useAuth();

  const isL4 = L4_POSITIONS.includes(user?.position || '');
  // DELETE /api/positions/:id is limited to these roles
  // const canArchive = !!user?.roles.some((r) => r === 'SuperAdmin' || r === 'SysAdmin');

  const fetchPositions = async () => {
    try {
      // Backend defaults to 50 rows; without a higher limit older positions are cut off
      const res = await api.get('/api/positions?includeArchived=true&limit=500');
      setPositions(res.data.data.positions);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch positions', err);
      setError('Failed to load positions. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPositions();
  }, []);

  async function handleArchive(id: number) {
    if (!confirm('Archive this JD? It will be hidden from active listings.')) return;
    try {
      // Soft delete: sets is_active = false. /api/jds has no DELETE route.
      await api.delete(`/api/positions/${id}`);
      setPositions((prev) => prev.map((p) => (p.id === id ? { ...p, is_active: false } : p)));
    } catch (err) {
      alert((isAxiosError(err) && err.response?.data?.message) || 'Failed to archive JD');
    }
  }

  async function handleApprove(id: number) {
    if (!confirm('Approve this JD?')) return;
    try {
      await api.post(`/api/jds/${id}/approve`);
      await fetchPositions(); // Refresh list para maging Active na
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to approve JD');
    }
  }

  const filtered = positions.filter((p) => {
    const matchesSearch =
      p.job_title.toLowerCase().includes(search.toLowerCase()) ||
      p.job_id.toLowerCase().includes(search.toLowerCase()) ||
      (p.campaign && p.campaign.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;
    if (filter === 'active') return p.is_active;
    if (filter === 'jd') return p.jd_status === 'For Approval';
    if (filter === 'inactive') return isArchived(p);

    if (filter === 'all') return !isArchived(p);
    return true;
  });

  const activeCount = positions.filter((p) => p.is_active).length;
  const jdCount = positions.filter((p) => p.jd_status === 'For Approval').length;
  const inactiveCount = positions.filter(isArchived).length;
  const totalOpenSeats = positions
    .filter((p) => p.is_active)
    .reduce((sum, p) => sum + p.quantity, 0);

  // ── DEFINE COLUMNS DYNAMICALLY ──
  const columns: Column<Position>[] = [
    {
      key: 'job_id',
      header: 'Position ID',
      render: (p) => <span className="mono">{p.job_id}</span>,
    },
    {
      key: 'title',
      header: 'Title',
      render: (p) => (
        <>
          <div style={{ fontWeight: 600 }}>{p.job_title}</div>
          <div className="text-muted" style={{ fontSize: 'var(--fs-xs)' }}>
            Reports to: {reportsToLabel(p.endorser, p.immediate_supervisor) || '—'}
          </div>
        </>
      ),
    },
  { key: 'department', header: 'Department', render: (p) => p.department?.name || '—' },
    {
      key: 'bu',
      header: 'Business Unit',
      render: (p) => (
        <>
          <div>{p.business_unit || 'N/A'}</div>
          {/* <div className="text-muted" style={{ fontSize: 'var(--fs-xs)' }}>
            {p.services || '—'}
          </div> */}
        </>
      ),
    },
    { key: 'campaign', header: 'Campaign', render: (p) => p.campaign || 'N/A' },
    { key: 'rank', header: 'Rank', align: 'center', render: (p) => p.rank || '—' },
    { key: 'pay_band', header: 'Pay Band', align: 'center', render: (p) => p.pay_band || '—' },
    {
      key: 'hiring_track',
      header: 'Hiring Track',
      align: 'center',
      render: (p) =>
        p.hiring_track === 'With training' ? (
          <span className="badge badge-blue">With training</span>
        ) : p.hiring_track === 'No training' ? (
          <span className="badge badge-purple">No training</span>
        ) : (
          '—'
        ),
    },
    {
      key: 'equipment_kit',
      header: 'Equipment Kit',
      align: 'center',
      render: (p) =>
        p.equipment_kit ? <span className="badge badge-success">{p.equipment_kit}</span> : <span className="badge badge-warning">No kit yet</span>,
    },
    { key: 'quantity', header: 'Open Seats', align: 'center', render: (p) => p.quantity },
    {
      key: 'status',
      header: 'Status',
      align: 'center',
      render: (p) => {
        if (p.jd_status === 'For Approval') {
          return <span className="badge badge-warning">For Approval</span>;
        }
        if (p.jd_status === 'Draft') {
          return <span className="badge badge-neutral">Draft</span>;
        }
        if (p.jd_status === 'Rejected') {
          return <span className="badge badge-danger">Rejected</span>;
        }
        if (p.is_active) {
          return <span className="badge badge-success">Active</span>;
        }
        return <span className="badge badge-neutral">Archived</span>;
      },
    },
    {
      key: 'action',
      header: 'Action',
      align: 'center',
      render: (p) => {
        return (
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {/* Approve Button (L4 only) */}
            {p.jd_status === 'For Approval' && isL4 && (
              <button
                className="btn btn-ghost btn-sm"
                style={{ color: 'var(--success-fg)' }}
                title="Approve JD"
                onClick={() => handleApprove(p.id)}
              >
                <Check size={18} />
              </button>
            )}

            <button
              className="btn btn-ghost btn-sm"
              title="Update JD"
              onClick={() => navigate(`/jds/${p.id}/edit`)}
            >
              <Pencil size={18} />
            </button>

            <button
              className="btn btn-ghost btn-sm"
              style={{ color: 'var(--danger-fg)' }}
              title="Archive JD"
              onClick={() => handleArchive(p.id)}
            >
              <Archive size={18} />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <p className="label-uppercase">Employee Master</p>
          <h1>Position catalog</h1>
          <p className="text-muted mt-1">
            Every MRF and every hire starts from a position here. A position that doesn't exist yet
            comes in through JD creation.
          </p>
        </div>
        <div className="flex gap-2">
          {/* <button className="btn btn-secondary" onClick={() => navigate('/mrfs/new')}>
            Raise MRF
          </button> */}
          <button className="btn btn-primary" onClick={() => navigate('/jds/new')}>
            <Plus size={18} /> Create JD
          </button>
        </div>
      </div>

      <div className="stat-grid mt-6">
        <div className="stat-tile">
          <div className="stat-tile-icon">
            <Briefcase size={24} />
          </div>
          <div>
            <div className="stat-tile-value">{positions.length}</div>
            <div className="stat-tile-label">Positions in catalog</div>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-icon">
            <Users size={24} />
          </div>
          <div>
            <div className="stat-tile-value">{totalOpenSeats}</div>
            <div className="stat-tile-label">Open MRF seats</div>
          </div>
        </div>
        <div className="stat-tile">
          <div className="stat-tile-icon">
            <FileText size={24} />
          </div>
          <div>
            <div className="stat-tile-value">{jdCount}</div>
            <div className="stat-tile-label">JDs awaiting approval</div>
          </div>
        </div>
        <div className="stat-tile">
          <div
            className="stat-tile-icon"
            style={{ background: 'var(--warning-bg)', color: 'var(--warning-fg)' }}
          >
            <AlertCircle size={24} />
          </div>
          <div>
            <div className="stat-tile-value">
              {positions.filter((p) => p.is_active && !p.equipment_kit).length}
            </div>
            <div className="stat-tile-label">Active, no kit</div>
          </div>
        </div>
      </div>

      <div className="toolbar mt-6">
        <div className="search-wrap">
          <Search size={18} className="search-icon" />
          <input
            type="text"
            className="form-input search-input"
            placeholder="Search ID, title, campaign"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="chips">
          <button
            className={`chip ${filter === 'all' ? 'chip-active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All <span className="chip-count">{positions.filter((p) => !isArchived(p)).length}</span>
          </button>
          <button
            className={`chip ${filter === 'active' ? 'chip-active' : ''}`}
            onClick={() => setFilter('active')}
          >
            Active <span className="chip-count">{activeCount}</span>
          </button>
          <button
            className={`chip ${filter === 'jd' ? 'chip-active' : ''}`}
            onClick={() => setFilter('jd')}
          >
            JD for approval <span className="chip-count">{jdCount}</span>
          </button>
          <button
            className={`chip ${filter === 'inactive' ? 'chip-active' : ''}`}
            onClick={() => setFilter('inactive')}
          >
            Archived <span className="chip-count">{inactiveCount}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="notice notice-danger mt-4" role="alert">
          {error}
        </div>
      )}

      <div className="mt-4">
        <DataTable
          columns={columns}
          data={filtered}
          keyExtractor={(p) => p.id}
          loading={loading}
          emptyState={
            <div className="empty-state">
              <div className="empty-state-icon">
                <Briefcase size={32} />
              </div>
              <h3>No position matches</h3>
              <p>
                Check the spelling or clear a filter. If the position really doesn't exist yet,
                create its JD first.
              </p>
              <button className="btn btn-primary mt-4" onClick={() => navigate('/jds/new')}>
                Create JD
              </button>
            </div>
          }
        />
      </div>
    </AppShell>
  );
}
