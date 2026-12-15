import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { type Mrf } from '../types/mrf';
import { type Application } from '../types/application';

interface BatchEndorsementDialogProps {
  mrf: Mrf;
  ready: Application[];
  // jobOfferCount: number;
  onConfirm: (payload: {
    batch_start?: string;
    batch_end?: string;
    trainer?: string;
    notes?: string;
  }) => Promise<void>;
  onCancel: () => void;
}

// const TRAINERS = ['M. Villareal · Healthcare', 'J. Santos', 'A. Reyes', 'C. Dela Cruz'];

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

export function BatchEndorsementDialog({
  mrf,
  ready,
  // jobOfferCount,
  onConfirm,
  onCancel,
}: BatchEndorsementDialogProps) {
  const [batchStart, setBatchStart] = useState('');
  const [batchEnd, setBatchEnd] = useState('');
  // const [trainer, setTrainer] = useState('');
  const [loading, setLoading] = useState(false);

  const requested = mrf.requested_headcount;
  const inBatch = ready.length;
  const stillToFill = Math.max(0, requested - mrf.passed_final_count);
  const requiresTraining = mrf.hiring_track === 'With training';

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm({
        batch_start: batchStart || undefined,
        batch_end: batchEnd || undefined,
        // trainer: trainer || undefined,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div className="et-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="et-dialog-header">
          <div>
            <h2>Endorse MRF batch to trainer</h2>
            <p className="et-dialog-subtitle">
              <span className="mono">{mrf.mrf_number}</span> · {mrf.position_name}
              {requiresTraining && ' · position requires training'}
            </p>
          </div>
          <button className="et-dialog-close" onClick={onCancel}>×</button>
        </div>

        {/* Body */}
        <div className="et-dialog-body">
          {/* 4 Tiles */}
          <div className="et-counts-grid">
            <div className="et-count-box">
              <span className="et-count-label">Requested</span>
              <span className="et-count-value">{requested}</span>
            </div>
            <div className="et-count-box highlight">
              <span className="et-count-label">In this batch</span>
              <span className="et-count-value">{inBatch}</span>
            </div>
            <div className="et-count-box">
              <span className="et-count-label">Still at job offer</span>
              {/* <span className="et-count-value">{jobOfferCount}</span> */}
            </div>
            <div className="et-count-box">
              <span className="et-count-label">Still to fill</span>
              <span className="et-count-value">{stillToFill}</span>
            </div>
          </div>

          {/* 3 Fields */}
          <div className="et-fields-grid">
            {/* <label>
              <span>Trainer</span>
              <select value={trainer} onChange={(e) => setTrainer(e.target.value)}>
                <option value="">Select trainer...</option>
                {TRAINERS.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label> */}
            <label>
              <span>Batch start</span>
              <input type="date" value={batchStart} onChange={(e) => setBatchStart(e.target.value)} />
            </label>
            <label>
              <span>Batch end</span>
              <input type="date" value={batchEnd} onChange={(e) => setBatchEnd(e.target.value)} />
            </label>
          </div>

          {/* Roster */}
          <div className="et-roster-box">
            <div className="et-roster-header">
              <span>Batch roster · everyone in Ready to endorse</span>
              <span>{inBatch} trainee{inBatch !== 1 ? 's' : ''}</span>
            </div>
            <div className="et-roster-list">
              {ready.map((app) => {
                const missing = app.documents?.filter((d) => d.status !== 'verified').length ?? 0;
                const name = `${app.applicant?.first_name ?? ''} ${app.applicant?.last_name ?? ''}`.trim();
                const appCode = app.id.slice(0, 8).toUpperCase();
                const offerDate = formatDate(app.job_offer?.accepted_at);
                
                return (
                  <div key={app.id} className="et-roster-row">
                    <div className="et-roster-info">
                      <div className="et-roster-name">{name}</div>
                      <div className="et-roster-sub">
                        APP-{appCode} {offerDate && `· offer accepted ${offerDate}`}
                      </div>
                    </div>
                    {missing === 0 ? (
                      <span className="et-pill green">✓ 201 complete</span>
                    ) : (
                      <span className="et-pill amber">201 · {missing} missing</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Warning */}
          <div className="et-warning">
            <TriangleAlert size={16} />
            <p>
              This batch has {inBatch} of the {requested} requested. A batch can also go over the requested number. 
              {/* The {jobOfferCount} applicants still at job offer aren't included. 201 gaps don't stop training, 
              but Payroll can't issue an EID until the file is complete. */}
            </p>
          </div>

          {/* Next */}
          <div className="et-next-steps">
            <h4>What happens next</h4>
            <p>
              The trainer gets the MRF as one batch, with its roster. The training DTR is created per trainee from the 
              batch calendar. The campaign and final position are set at department endorsement, after training.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="et-dialog-footer">
          <button className="et-btn-outline" onClick={onCancel} disabled={loading}>Cancel</button>
          <button className="et-btn-primary" onClick={handleConfirm} disabled={loading || inBatch === 0}>
            {loading ? 'Endorsing...' : `Endorse batch of ${inBatch} to trainer`}
          </button>
        </div>
      </div>
    </div>
  );
}