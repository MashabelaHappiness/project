import React from 'react';

export default function ConfusionMatrix({ cm, sub }) {
  if (!cm || cm.length !== 2) {
    return <p style={{ color: 'var(--gray-500)', padding: 20 }}>No confusion matrix available.</p>;
  }
  const [[tn, fp], [fn, tp]] = cm;
  const cells = [
    { label: 'True Negative', val: tn, cls: 'cm-tn' },
    { label: 'False Positive', val: fp, cls: 'cm-fp' },
    { label: 'False Negative', val: fn, cls: 'cm-fn' },
    { label: 'True Positive', val: tp, cls: 'cm-tp' },
  ];
  return (
    <>
      <div className="cm-grid">
        {cells.map((c) => (
          <div className={`cm-cell ${c.cls}`} key={c.label}>
            <div>
              <div className="cm-label">{c.label}</div>
              {c.val}
            </div>
          </div>
        ))}
      </div>
      {sub && (
        <div className="cm-legend">
          <span>
            <span className="verdict-badge real" style={{ fontSize: 11, padding: '3px 8px' }}>
              True
            </span>{' '}
            correct
          </span>
          <span>
            <span className="verdict-badge fake" style={{ fontSize: 11, padding: '3px 8px' }}>
              Error
            </span>{' '}
            misclassified
          </span>
        </div>
      )}
    </>
  );
}

