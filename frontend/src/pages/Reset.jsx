import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { API } from '../api/client';
import Alert from '../components/Alert';
import AuthLayout from './AuthLayout';

export default function Reset() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const data = await API.resetPassword({ email: email.trim(), new_password: password });
      setMessage(data.message || 'Password reset.');
      setTimeout(() => navigate('/login'), 1400);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password."
      subtitle="Enter the email linked to your account and choose a new password. For this capstone demo, the reset is completed directly."
    >
      <div className="auth-head">
        <h2>Reset Password</h2>
        <p>We&apos;ll update your password so you can sign back in.</p>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {message && <Alert type="success">{message}</Alert>}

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
            New Password <span className="req">*</span>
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
        </div>
        <div className="form-actions" style={{ flexDirection: 'column', gap: 10 }}>
          <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'Resetting…' : 'Reset Password'}
          </button>
        </div>
      </form>

      <p className="auth-alt">
        Remembered it? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}

