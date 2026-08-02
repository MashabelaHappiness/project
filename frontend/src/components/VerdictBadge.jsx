import React from 'react';

const ICONS = {
  FAKE: 'fa-triangle-exclamation',
  REAL: 'fa-circle-check',
  UNCERTAIN: 'fa-circle-question',
};

export default function VerdictBadge({ verdict, size }) {
  const v = (verdict || 'UNCERTAIN').toUpperCase();
  const cls = v.toLowerCase();
  const icon = ICONS[v] || ICONS.UNCERTAIN;
  return (
    <span
      className={`verdict-badge ${cls}`}
      style={size ? { fontSize: '11px', padding: '4px 9px' } : undefined}
    >
      <i className={`fa-solid ${icon}`}></i> {v}
    </span>
  );
}

