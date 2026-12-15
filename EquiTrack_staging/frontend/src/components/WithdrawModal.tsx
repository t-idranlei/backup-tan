import { useState } from 'react';

interface Props {
  applicantName: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

export function WithdrawModal({ applicantName, onConfirm, onCancel }: Props) {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    onConfirm(reason);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100
    }}>
      <div className="card" style={{ maxWidth: 400, width: '90%', padding: 24 }}>
        <h2 className="card-title-text mb-2">Mark as Withdrawn?</h2>
        <p className="text-sm text-muted mb-4">
          Are you sure you want to mark <strong>{applicantName}</strong> as withdrawn?
        </p>

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <label className="form-label">Reason (optional)</label>
            <textarea
              className="form-input"
              rows={3}
              placeholder="e.g. No show, accepted another offer, etc."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button type="button" className="btn-outline" onClick={onCancel} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn-danger" disabled={loading}>
              {loading ? 'Processing...' : 'Mark as Withdrawn'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}