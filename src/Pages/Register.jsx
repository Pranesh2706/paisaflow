import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Wallet, Eye, EyeOff, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      return setError("Enter your name.");
    }

    if (password.length < 8 || password.length > 72) {
      return setError("Password must be 8 to 72 characters.");
    }

    if (password !== confirm) {
      return setError("Passwords do not match.");
    }

    if (!accepted) {
      return setError("Please accept the terms to continue.");
    }

    setSubmitting(true);
    const result = await register(name.trim(), email.trim(), password);
    setSubmitting(false);

    if (!result.success) {
      return setError(result.message);
    }

    // The backend logs you in straight after sign-up, so go to the dashboard.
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

      <div className="register-wrapper">
        <form className="auth-form register-form" onSubmit={handleSubmit}>
          <div className="form-heading">
            <span className="form-eyebrow">GET STARTED FOR FREE</span>
            <h2>Create your account</h2>
            <p>Start building better money habits today.</p>
          </div>

          {error && <div className="auth-error">{error}</div>}

          <label>Full name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            autoComplete="name"
            maxLength={100}
            required
          />

          <label>Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />

          <label>Password</label>
          <div className="password-field">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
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

          <label>Confirm password</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            required
          />

          <label className="remember-label">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
            />
            I agree to the terms and privacy policy.
          </label>

          <button className="auth-submit" disabled={submitting}>
            {submitting ? "Creating account..." : "Create account"}
            <ArrowRight size={18} />
          </button>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
