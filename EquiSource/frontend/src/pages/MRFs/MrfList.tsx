import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Search, Plus } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { DataTable, type Column } from '../../components/ui/DataTable';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';

interface Mrf {
  id: number;
  mrf_number: string;
  request_type: string;
  status: string;
  current_step: number;
  total_steps: number;
  created_at: string;
  requestor?: { id: number; name: string };
  position?: { id: number; job_id: string; job_title: string };
}

export function MrfList() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [mrfs, setMrfs] = useState<Mrf[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('all'); // all, pending, approved, rejected

  const fetchMrfs = async () => {
    try {
      setError(null);
      const res = await api.get('/api/mrfs?limit=500'); // M9: Raise limit para lumabas lahat (or i-paginate later)
      setMrfs(res.data.data.mrfs);
    } catch (err: any) {
      console.error('Failed to load MRFs', err);
      setError(err.response?.data?.message || 'Failed to load MRFs. Please refresh the page.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMrfs();
  }, []);

  const filtered = mrfs.filter((m) => {
    const matchesSearch =
      m.mrf_number.toLowerCase().includes(search.toLowerCase()) ||
      (m.position?.job_title || '').toLowerCase().includes(search.toLowerCase()) ||
      (m.requestor?.name || '').toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (filter === 'pending') return m.status === 'Submitted' || m.status === 'In Review';
    if (filter === 'approved') return m.status === 'Approved';
    if (filter === 'rejected') return m.status === 'Rejected' || m.status === 'Returned';
    return true;
  });

  const pendingCount = mrfs.filter(
    (m) => m.status === 'Submitted' || m.status === 'In Review'
  ).length;
  const approvedCount = mrfs.filter((m) => m.status === 'Approved').length;
  const rejectedCount = mrfs.filter(
    (m) => m.status === 'Rejected' || m.status === 'Returned'
  ).length;

  const columns: Column<Mrf>[] = [
    {
      key: 'mrf_number',
      header: 'MRF Number',
      render: (m) => <span className="mono font-bold">{m.mrf_number}</span>,
    },
    {
      key: 'requestor',
      header: 'Requestor',
      render: (m) => m.requestor?.name || '—',
    },
    {
      key: 'position',
      header: 'Position',
      render: (m) => (
        <>
          <div>{m.position?.job_title || '—'}</div>
          <div className="text-muted text-xs">{m.position?.job_id}</div>
        </>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (m) => m.request_type,
    },
    {
      key: 'status',
      header: 'Status',
      render: (m) => {
        let badgeClass = 'badge-neutral';
        if (m.status === 'Approved') badgeClass = 'badge-success';
        else if (m.status === 'Rejected') badgeClass = 'badge-danger';
        else if (m.status === 'In Review' || m.status === 'Submitted' || m.status === 'Returned')
          badgeClass = 'badge-warning';

        return <span className={`badge ${badgeClass}`}>{m.status}</span>;
      },
    },
    {
      key: 'date',
      header: 'Date',
      render: (m) => {
        const dateValue = m.created_at || (m as any).createdAt;

        if (!dateValue) return '—';

        const date = new Date(dateValue);
        return isNaN(date.getTime()) ? '—' : date.toLocaleDateString();
      },
    },
    {
      key: 'action',
      header: 'Action',
      align: 'center',
      render: (m) => (
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/mrfs/${m.id}`)}>
          View
        </button>
      ),
    },
  ];

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <p className="label-uppercase">MRF</p>
          <h1>Manpower Requests</h1>
          <p className="text-muted mt-1">
            {user?.position === 'Manager' || user?.position === 'Senior Manager'
              ? 'All MRFs across your department. Pending approvals are highlighted.'
              : 'All MRFs you can view.'}
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-primary" onClick={() => navigate('/mrfs/new')}>
            <Plus size={16} /> New MRF
          </button>
        </div>
      </div>

      <div className="toolbar mt-6">
        <div className="search-wrap">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="form-input search-input"
            placeholder="Search MRF number, requestor, position"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="chips">
          <button
            className={`chip ${filter === 'all' ? 'chip-active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All <span className="chip-count">{mrfs.length}</span>
          </button>
          <button
            className={`chip ${filter === 'pending' ? 'chip-active' : ''}`}
            onClick={() => setFilter('pending')}
          >
            Pending <span className="chip-count">{pendingCount}</span>
          </button>
          <button
            className={`chip ${filter === 'approved' ? 'chip-active' : ''}`}
            onClick={() => setFilter('approved')}
          >
            Approved <span className="chip-count">{approvedCount}</span>
          </button>
          <button
            className={`chip ${filter === 'rejected' ? 'chip-active' : ''}`}
            onClick={() => setFilter('rejected')}
          >
            Returned / Rejected <span className="chip-count">{rejectedCount}</span>
          </button>
        </div>
      </div>

      <div className="mt-4">
        {error && (
          <div className="notice notice-danger mb-4" role="alert">
            {error}
          </div>
        )}

        <DataTable
          columns={columns}
          data={filtered}
          keyExtractor={(m) => m.id}
          loading={loading}
          emptyState={
            <div className="empty-state">
              <div className="empty-state-icon">
                <FileText size={32} />
              </div>
              <h3>No MRFs found</h3>
              <p>When you submit a request, it will show up here.</p>
              <button className="btn btn-primary mt-4" onClick={() => navigate('/mrfs/new')}>
                <Plus size={16} /> Create MRF
              </button>
            </div>
          }
        />
      </div>
    </AppShell>
  );
}
