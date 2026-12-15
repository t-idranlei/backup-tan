import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { extractError } from "../api/client";

export function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(username, password);
      navigate("/mrfs");
    } catch (err: any) {
      // No response = request never reached the API (server down, CORS, wrong URL).
      setError(
        err?.response
          ? extractError(err)
          : `Can't reach the server (${err?.message || "network error"}). Check that the backend is running and that you opened the app at http://localhost:5227.`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-layout">
      {/* Left Side - Blue Branding Panel */}
      <div className="login-left">
        <div className="login-brand">
          <div
            className="brand-mark"
            style={{ background: "#fff", color: "#4f46e5" }}
          >
            E
          </div>
          <span style={{ color: "#fff" }}>EquiTrack</span>
        </div>

        <div className="login-marketing">
          <span className="marketing-label">
            APPLICANT TRACKER AND RECRUITMENT POOL
          </span>
          <h1 className="marketing-title">
            Your Talent. Your Pipeline. One Platform.
          </h1>
          <p className="marketing-desc">
            Streamline applicant tracking and recruitment management with one
            platform designed for smarter hiring.
          </p>
        </div>

        <div className="login-footer-left">
          Equicom Services, Inc. · For authorized users only
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="login-right">
        <div className="login-form-container">
          <div className="login-form-logo">
            <img src="/equiserve_blue_logo.png" alt="EquiServe" className="login-logo-img" />
          </div>
          <h2 className="login-title">Sign in</h2>
          <p className="login-subtitle">
            Use your company username and your network password.
          </p>

          <form onSubmit={handleSubmit} className="login-form">
            {error && <div className="login-error">{error}</div>}

            <div className="form-group">
              <label className="form-label">Username</label>
              <input
                type="text"
                className="form-input"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button type="button" className="btn-show-pass" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="login-help">
            <p>
              <strong>Forgot your password?</strong> Contact DIO — the ERP
              doesn't store passwords.
            </p>
            <p>
              <strong>No company username yet?</strong> IT creates it after
              you're hired. You can sign in once it's set up and linked to your
              employee record.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
