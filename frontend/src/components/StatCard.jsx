import React from 'react';

export default function StatCard({ label, value, sub, cls = 'navy', icon = 'fa-chart-simple' }) {
  return (
    <div className="card stat-card">
      <div className={`stat-icon ${cls}`}>
        <i className={`fa-solid ${icon}`}></i>
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

