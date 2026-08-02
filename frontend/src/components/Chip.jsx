import React from 'react';

export default function Chip({ children, tone = 'navy' }) {
  return <span className={`chip chip-${tone}`}>{children}</span>;
}

