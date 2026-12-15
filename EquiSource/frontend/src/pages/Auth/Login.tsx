import { useState, type FormEvent } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

const IT_SUPPORT_EMAIL = 'equiserve.dio@equicomservices.com';

export function Login() {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    if (user?.must_change_password) {
      return <Navigate to="/change-password" replace />;
    }
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const loggedInUser = await login({ username, password });
      const from = (location.state as { from?: { pathname: string } })?.from?.pathname;

      if (loggedInUser.must_change_password) {
        navigate('/change-password', { replace: true });
      } else {
        navigate(from || '/dashboard', { replace: true });
      }
    } catch (err: any) {
      // L1 Fix: Pull the exact error message from the backend response
      const message = err.response?.data?.message || err.message || 'Login failed';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      {/* Brand panel */}
      <div className="login-brand">
        <div className="login-brand-content">
          <div className="login-brand-logo">
            <img src="/equiserve-icon.jpg" alt="EquiServe" className="login-brand-icon" />
            <span className="login-brand-name">EquiSource</span>
          </div>
          <div className="login-brand-hero">
            <p className="login-brand-eyebrow">MANPOWER REQUEST MANAGEMENT</p>
            <h1 className="login-brand-title">Great teams start with the right people.</h1>
            <p className="login-brand-sub">
              Position catalog, job descriptions, manpower requests and approvals, all in one place.
            </p>
          </div>
          <div className="login-brand-footer">
            Equicom Services, Inc. · For authorized users only
          </div>
        </div>
      </div>

      {/* Form panel */}
      <div className="login-form-panel">
        <div className="login-form-wrap">
          <div className="login-form-logo">
            <img src="/equiserve_blue_logo.png" alt="EquiServe" className="login-logo-img" />
          </div>

          <div className="login-form-header">
            <h2 className="login-title">Sign in</h2>
          </div>

          {error && (
            <div className="notice notice-danger" role="alert">
              <AlertCircle size={18} />
              <div>{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-group">
              <label htmlFor="username" className="form-label">
                Username
              </label>
              <input
                id="username"
                type="text"
                className="form-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                autoComplete="username"
                autoFocus
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password" className="form-label">
                Password
              </label>
              <div className="password-wrap">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  <span>{showPassword ? 'Hide' : 'Show'}</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="login-help">
            <p>
              <strong>Forgot your password?</strong> Contact{' '}
              <a
                href={`mailto:${IT_SUPPORT_EMAIL}?subject=Password Reset Request`}
                className="login-help-link"
                title={`Email ${IT_SUPPORT_EMAIL}`}
              >
                DIO
              </a>{' '}
              — the ERP doesn't store passwords.
            </p>
            <p>
              <strong>No company email yet?</strong> IT creates it after you're hired. You can sign
              in once it's linked to your employee record.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
