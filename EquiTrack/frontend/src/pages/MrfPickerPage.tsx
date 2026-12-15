import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { MrfStats } from '../components/MrfStats';
import { listMrfs } from '../api/mrfs';
import { type Mrf } from '../types/mrf';

export function MrfPickerPage() {
  const [mrfs, setMrfs] = useState<Mrf[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('All');

  useEffect(() => {
    listMrfs().then(data => {
      setMrfs(data);
      setLoading(false);
    }).catch(err => {
      console.error("Failed to load MRFs", err);
      setLoading(false);
    });
  }, []);

  // Filtering Logic
  const filteredMrfs = useMemo(() => {
    return mrfs.filter(mrf => {
      // 1. Search Filter
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch = 
        mrf.mrf_number.toLowerCase().includes(searchLower) ||
        mrf.position_name.toLowerCase().includes(searchLower);

      // 2. Tab Filter
      let matchesTab = true;
      if (activeTab === 'With training') matchesTab = mrf.hiring_track === 'With training';
      else if (activeTab === 'Direct to dept') matchesTab = mrf.hiring_track === 'No training';
      else if (activeTab === 'Need attention') matchesTab = false; // Wala pa tayong logic for this

      return matchesSearch && matchesTab;
    });
  }, [mrfs, searchQuery, activeTab]);

  if (loading) return <div className="p-6">Loading MRFs...</div>;

  return (
    <div className="page-container" style={{ maxWidth: '100%', padding: '0 32px' }}>
      
      {/* Page Header */}
      <div className="page-header" style={{ marginBottom: '32px' }}>
        <div>
          <span className="meta-label" style={{ color: '#4f46e5', fontWeight: 600, letterSpacing: '0.5px' }}>APPLICANT TRACKER</span>
          <h1 className="page-title" style={{ fontSize: '28px', marginTop: '4px' }}>Open MRFs</h1>
          <p className="page-subtitle">Approved MRFs endorsed to Recruitment...</p>
        </div>
        <div className="page-actions">
          <button className="btn-outline">Import from a file</button>
          <button className="btn-primary">+ Pool an applicant</button>
        </div>
      </div>

      {/* Stats Cards */}
      <MrfStats mrfs={mrfs} />

      {/* Search and Filter Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div className="topbar-search" style={{ width: '350px', background: '#fff', border: '1px solid #e2e8f0' }}>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#64748b" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input 
            type="text" 
            placeholder="Search ID, title, campaign" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="tabs" style={{ background: '#f1f5f9' }}>
          {['All', 'With training', 'Direct to dept', 'Need attention'].map(tab => (
            <button 
              key={tab}
              className={`tab ${activeTab === tab ? 'is-active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'All' ? `All (${mrfs.length})` : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Main Table Area */}
      <div className="card" style={{ border: 'none', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr style={{ background: '#f8fafc' }}>
                <th>MRF AND POSITION</th>
                <th>TRACK - TYPE</th>
                <th>PASSED VS REQUESTED</th>
                <th>SITE</th>
                <th>NEEDED BY</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filteredMrfs.map(mrf => {
                const requested = mrf.requested_headcount || 0;
                const passed = mrf.passed_final_count || 0;
                const progressWidth = requested > 0 ? (passed / requested) * 100 : 0;

                return (
                  <tr key={mrf.id} style={{ background: '#fff' }}>
                    <td>
                      <Link to={`/mrfs/${mrf.id}/pool`} className="mrf-link">
                        {mrf.mrf_number}
                      </Link>
                      <div className="text-muted text-sm">{mrf.position_name}</div>
                    </td>
                    <td>
                      {mrf.hiring_track && (
                        <span className={mrf.hiring_track === 'With training' ? 'badge badge-blue' : 'badge badge-purple'} style={{ marginBottom: '4px', display: 'inline-block' }}>
                          {mrf.hiring_track}
                        </span>
                      )}
                      <div className="text-muted text-sm mt-1">{mrf.request_type || 'Additional'}</div>
                    </td>
                    <td>
                      <div className="progress-bar" style={{ marginBottom: '8px' }}>
                        <div className="progress-fill" style={{ width: `${progressWidth}%` }} />
                      </div>
                      <span className="text-sm text-muted">{passed} of {requested} needed</span>
                    </td>
                    <td>
                      <span className="text-sm font-bold" style={{ color: '#334155' }}>{mrf.site?.code || 'N/A'}</span>
                    </td>
                    <td>
                      <span className="text-sm" style={{ color: '#334155' }}>{mrf.date_needed || 'TBD'}</span>
                    </td>
                    <td>
                      <span className="badge badge-green">On track</span>
                    </td>
                  </tr>
                );
              })}
              
              {filteredMrfs.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: '#64748b' }}>
                    No MRFs found matching your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}