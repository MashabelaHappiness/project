import React from 'react';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <div className="logo-row">
          <div className="logo">
            <i className="fa-solid fa-shield-halved"></i>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 20 }}>TruthLens</div>
            <div style={{ fontSize: 11, letterSpacing: 2, color: '#8fa3c0' }}>FAKE NEWS DETECTION</div>
          </div>
        </div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="auth-card-wrap">
        <div className="auth-card">{children}</div>
      </div>
    </div>
  );
}

