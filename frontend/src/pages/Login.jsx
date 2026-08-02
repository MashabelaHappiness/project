import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import AuthLayout from './AuthLayout';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login({ email: email.trim(), password });
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Verify before you share."
      subtitle="TruthLens helps you distinguish credible reporting from fabricated content using a trained NLP model, transparent explanations, and real performance data."
    >
      <div className="auth-head">
        <h2>Sign In</h2>
        <p>Access your account to view history and submit articles.</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="email">
            Email Address <span className="req">*</span>
          </label>
          <input
            className="form-control"
            type="email"
            id="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label className="form-label" htmlFor="password">
            Password <span className="req">*</span>
          </label>
          <input
            className="form-control"
            type="password"
            id="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="form-actions" style={{ flexDirection: 'column', gap: 10 }}>
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign In'}
          </button>
        </div>
      </form>

      <p className="auth-alt">
        <Link to="/reset">Forgot your password?</Link>
      </p>
      <p className="auth-alt">
        Don&apos;t have an account? <Link to="/signup">Create one</Link>
      </p>
      <p className="auth-alt" style={{ fontSize: 12, color: 'var(--gray-500)' }}>
        Demo accounts: <strong>demo@truthlens.dev / demo123</strong> ·{' '}
        <strong>admin@truthlens.dev / admin123</strong>
      </p>
    </AuthLayout>
  );
}

