import React from 'react';

export default function Alert({ type = 'error', children }) {
  const icons = {
    error: 'fa-circle-exclamation',
    success: 'fa-circle-check',
    info: 'fa-circle-info',
  };
  return (
    <div className={`alert alert-${type}`}>
      <i className={`fa-solid ${icons[type] || icons.error}`}></i>
      <span>{children}</span>
    </div>
  );
}

