import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import api from '../../api/axios';

export function ChangePassword() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/api/auth/change-password', {
        currentPassword,
        newPassword,
      });

      setSuccess(true);

      // N4 Fix: Don't call refreshUser() because the token is now invalid.
      // Just show success, then force logout and redirect to login.
      setTimeout(async () => {
        await logout();
        navigate('/login', { replace: true });
      }, 1500);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to change password.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <h1>EquiSource</h1>
          <p>Manpower Request Management</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <h2>Update Password</h2>
          <p className="text-muted mb-4">
            You're using a default password. Please change it to continue.
          </p>

          {error && (
            <div className="notice notice-danger mb-4">
              <AlertCircle size={18} />
              <div>{error}</div>
            </div>
          )}

          {success && (
            <div className="notice notice-success mb-4">
              <CheckCircle2 size={18} />
              <div>Password updated successfully. Redirecting...</div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Current Password</label>
            <input
              type="password"
              className="form-input"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">New Password</label>
            <input
              type="password"
              className="form-input"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Confirm New Password</label>
            <input
              type="password"
              className="form-input"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={submitting || success}
          >
            {submitting ? 'Updating...' : 'Update Password'}
          </button>

          <button type="button" className="btn btn-ghost btn-block mt-2" onClick={handleLogout}>
            Logout
          </button>
        </form>
      </div>
    </div>
  );
}
