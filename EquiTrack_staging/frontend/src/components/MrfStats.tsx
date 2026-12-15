import {type Mrf } from '../types/mrf';

interface MrfStatsProps {
  mrfs: Mrf[];
}

export function MrfStats({ mrfs }: MrfStatsProps) {
  const openCount = mrfs.length;
  const passedCount = mrfs.reduce((sum, m) => sum + ((m as any).passed_final_count || 0), 0);
  // const requestedCount = mrfs.reduce((sum, m) => sum + (m.requested_headcount || 0), 0);
  
  return (
    <div className="stats-grid">
      {/* Card 1 */}
      <div className="stat-card" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#4f46e5" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
        </div>
        <div>
          <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', lineHeight: 1 }}>{openCount}</div>
          <div className="stat-label" style={{ marginTop: '4px' }}>OPEN MRFS</div>
        </div>
      </div>

      {/* Card 2 */}
      <div className="stat-card" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#4f46e5" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </div>
        <div>
          <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', lineHeight: 1 }}>{passedCount}</div>
          <div className="stat-label" style={{ marginTop: '4px' }}>PASSED FINAL INTERVIEW</div>
        </div>
      </div>

      {/* Card 3 */}
      <div className="stat-card" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#4f46e5" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
        </div>
        <div>
          <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', lineHeight: 1 }}>--</div>
          <div className="stat-label" style={{ marginTop: '4px' }}>PIPELINE IN POOL</div>
        </div>
      </div>

      {/* Card 4 */}
      <div className="stat-card" style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '16px', padding: '20px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#d97706" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        </div>
        <div>
          <div style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', lineHeight: 1 }}>0</div>
          <div className="stat-label" style={{ marginTop: '4px' }}>NEEDS ATTENTION</div>
        </div>
      </div>
    </div>
  );
}