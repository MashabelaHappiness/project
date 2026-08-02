import React from 'react';

export default function Loader({ label = 'Loading…' }) {
  return (
    <div className="loading-wrap">
      <div className="spinner"></div>
      <div>{label}</div>
    </div>
  );
}

