import React from 'react';

export default function ConfidenceMeter({ verdict, confidence, leftLabel = 'Real', rightLabel = 'Fake', caption }) {
  const cls = (verdict || 'uncertain').toLowerCase();
  const pct = Math.round((confidence || 0) * 100);
  return (
    <div className={`conf-meter ${cls}`} style={{ minWidth: 260 }}>
      <div className="meter-track">
        <div className="meter-fill" style={{ width: `${pct}%` }}></div>
      </div>
      <div className="meter-caption">
        <span>{leftLabel}</span>
        <span>{caption || `${pct}% confidence`}</span>
        <span>{rightLabel}</span>
      </div>
    </div>
  );
}

