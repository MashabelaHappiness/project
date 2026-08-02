import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import AuthLayout from './AuthLayout';

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signup({ full_name: fullName.trim(), email: email.trim(), password });
      navigate('/analyze');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Join the fact-checking mission."
      subtitle="Create an account to save your submission history, flag results for retraining, and contribute to a growing body of verified analyses."
    >
      <div className="auth-head">
        <h2>Create Account</h2>
        <p>Register to start analyzing and tracking articles.</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label" htmlFor="fullName">
            Full Name
          </label>
          <input
            className="form-control"
            type="text"
            id="fullName"
            placeholder="Jane Analyst"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
          />
        </div>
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
            minLength={6}
            placeholder="At least 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <div className="form-hint">Minimum 6 characters.</div>
        </div>
        <div className="form-actions" style={{ flexDirection: 'column', gap: 10 }}>
          <button className="btn btn-green btn-block" type="submit" disabled={busy}>
            {busy ? 'Creating account…' : 'Create Account'}
          </button>
        </div>
      </form>

      <p className="auth-alt">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}

