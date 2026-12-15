import { useState } from 'react';
import { api } from '../api/client';
import { Calendar } from 'lucide-react';

interface Props {
  applicationId: string;
  interviewType: 'initial' | 'final';
  onClose: () => void;
  onSuccess: () => void;
}

export function ScheduleInterviewModal({ applicationId, interviewType, onClose, onSuccess }: Props) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [interviewer, setInterviewer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) return setError("Date and time are required");
    
    setLoading(true);
    setError(null);
    try {
      const scheduledAt = new Date(`${date}T${time}`).toISOString();
      
      await api.post(`/api/applications/${applicationId}/schedule-interview`, {
        type: interviewType,
        scheduled_at: scheduledAt,
        interviewer
      });
      
      onSuccess();
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
      <div className="card" style={{ width: '100%', maxWidth: 400, padding: 24 }}>
        <h2 className="card-title-text mb-4">Book {interviewType === 'initial' ? 'Initial' : 'Final'} Interview</h2>
        
        {error && <div className="error-msg mb-4">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group mb-3">
            <label className="form-label">Date *</label>
            <input type="date" className="form-input" value={date} onChange={e => setDate(e.target.value)} required />
          </div>
          <div className="form-group mb-3">
            <label className="form-label">Time *</label>
            <input type="time" className="form-input" value={time} onChange={e => setTime(e.target.value)} required />
          </div>
          <div className="form-group mb-4">
            <label className="form-label">Interviewer</label>
            <input type="text" className="form-input" placeholder="e.g. Ms. HR" value={interviewer} onChange={e => setInterviewer(e.target.value)} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button type="button" className="btn-outline" onClick={onClose} disabled={loading}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Booking...' : 'Book Interview'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}