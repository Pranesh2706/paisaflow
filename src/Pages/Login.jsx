import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Wallet,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const result = await login(email.trim(), password, remember);

    setSubmitting(false);

    if (!result.success) {
      setError(result.message);
      return;
    }

    navigate("/", { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="auth-logo">
          <Wallet />
        </div>
        <span>
          Paisa<span>Flow</span>
        </span>
      </div>

      <div className="auth-layout">
        <div className="auth-showcase">
          <div className="showcase-badge">
            <TrendingUp size={15} /> YOUR FINANCIAL JOURNEY
          </div>

          <h1>
            Take control of
            <br />
            your <span>money.</span>
          </h1>
          <p className="showcase-text">
            One place to track your spending, manage your savings, and build a
            better financial future.
          </p>

          <div className="showcase-card">
            <div className="showcase-card-top">
              <span>YOUR FINANCIAL FREEDOM</span>
              <ShieldCheck size={19} />
            </div>
            <div className="showcase-amount">₹85,450</div>
            <div className="showcase-growth">✦ Small steps. Bigger goals.</div>
            <div className="showcase-bars">
              {[35, 55, 42, 75, 50, 85, 65, 100, 72, 90, 60, 95].map((v, i) => (
                <i key={i} style={{ height: `${v}%` }} />
              ))}
            </div>
          </div>

          <div className="showcase-caption">
            <span>01</span> Smart money management starts here.
          </div>
        </div>

        <div className="auth-form-side">
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-heading">
              <span className="form-eyebrow">WELCOME BACK</span>
              <h2>Sign in to PaisaFlow</h2>
              <p>Enter your details to access your dashboard.</p>
            </div>

            {error && <div className="auth-error">{error}</div>}

            <label>Email address</label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />

            <div className="password-label">
              <label>Password</label>
            </div>

            <div className="password-field">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </div>

            <label className="remember-label">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              Remember me
            </label>

            <button className="auth-submit" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
              <ArrowRight size={18} />
            </button>

            <div className="auth-divider">
              <span>SECURE PERSONAL FINANCE</span>
            </div>

            <div className="auth-security">
              <ShieldCheck size={17} />
              Your financial journey starts with a secure account.
            </div>

            <p className="auth-switch">
              Don't have an account? <Link to="/register">Create account</Link>
            </p>
          </form>
        </div>
      </div>

      <footer className="auth-footer">
        © 2026 PaisaFlow <span>Designed for smarter money decisions.</span>
      </footer>
    </div>
  );
}
