import React, { useEffect, useState } from 'react';
import { API } from '../api/client';
import Alert from '../components/Alert';
import Loader from '../components/Loader';
import StatCard from '../components/StatCard';
import ConfusionMatrix from '../components/ConfusionMatrix';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function Performance() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await API.performance();
        setData(res);
      } catch (err) {
        setError(err.status === 503 ? 'Model metadata not found. Run `py backend/train_model.py` first.' : err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Loader label="Loading model metrics…" />;
  if (error) return <Alert type="error">{error}</Alert>;

  const m = data.metrics || {};
  const comp = data.model_comparison || {};
  const names = Object.keys(comp);
  const accs = names.map((n) => (comp[n].accuracy || 0) * 100);

  const cards = [
    { label: 'Accuracy', value: m.accuracy ? (m.accuracy * 100).toFixed(1) + '%' : '—', sub: 'Held-out test set', cls: 'green' },
    { label: 'Precision (Fake)', value: m.precision_fake ? (m.precision_fake * 100).toFixed(1) + '%' : '—', sub: 'Of predicted FAKE, how many true', cls: 'navy' },
    { label: 'Recall (Fake)', value: m.recall_fake ? (m.recall_fake * 100).toFixed(1) + '%' : '—', sub: 'Of actual FAKE, how many caught', cls: 'amber' },
    { label: 'F1-Score (Fake)', value: m.f1_fake ? (m.f1_fake * 100).toFixed(1) + '%' : '—', sub: 'Harmonic mean P & R', cls: 'red' },
  ];

  return (
    <>
      <div className="page-head">
        <div className="breadcrumb">TruthLens / Performance</div>
        <h1 className="page-title">Model Performance &amp; Transparency</h1>
        <p className="page-desc">
          Live metrics from the trained model: accuracy, precision, recall, F1, confusion matrix, and model comparison.
        </p>
      </div>

      <div className="section-block">
        <div className="section-title">
          <span className="sec-num">1</span> Key Metrics{' '}
          <span style={{ fontWeight: 400, fontSize: 13, color: 'var(--gray-500)' }}>(FAKE class)</span>
        </div>
        <div className="grid grid-4">
          {cards.map((c) => (
            <StatCard key={c.label} {...c} />
          ))}
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">
          <span className="sec-num">2</span> Confusion Matrix
        </div>
        <div className="grid grid-2">
          <div className="card">
            <div className="card-head">
              <h3>Test Set Confusion Matrix</h3>
              <span className="card-sub">Real = TN+FP · Fake = FN+TP</span>
            </div>
            <ConfusionMatrix cm={data.confusion_matrix} />
          </div>
          <div className="card">
            <div className="card-head">
              <h3>Classification Report</h3>
            </div>
            <pre
              style={{
                background: 'var(--gray-50)',
                border: '1px solid var(--gray-200)',
                borderRadius: 8,
                padding: 14,
                fontSize: 12,
                overflow: 'auto',
                whiteSpace: 'pre-wrap',
              }}
            >
              {data.classification_report || '—'}
            </pre>
          </div>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">
          <span className="sec-num">3</span> Model Comparison
        </div>
        <div className="card">
          <p style={{ fontSize: 13, color: 'var(--gray-500)', marginBottom: 12 }}>
            Accuracy comparison across the models evaluated on the held-out test set.
          </p>
          <div className="chart-box">
            <Bar
              data={{
                labels: names,
                datasets: [
                  {
                    label: 'Accuracy (%)',
                    data: accs,
                    backgroundColor: names.map((n) => (n.includes('Ensemble') ? '#C0392B' : '#112542')),
                    borderRadius: 6,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true, max: 100, ticks: { callback: (v) => v + '%' } } },
              }}
            />
          </div>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">
          <span className="sec-num">4</span> Model Details
        </div>
        <div className="card">
          <div className="grid grid-2" style={{ gap: 12, fontSize: 14 }}>
            <div>
              <span className="stat-label">Architecture</span>
              <div style={{ marginTop: 4 }}>{data.model || '—'}</div>
            </div>
            <div>
              <span className="stat-label">Features</span>
              <div style={{ marginTop: 4 }}>{data.features || '—'}</div>
            </div>
            <div>
              <span className="stat-label">Training Samples</span>
              <div style={{ marginTop: 4 }}>{data.samples || '—'}</div>
            </div>
            <div>
              <span className="stat-label">Test Accuracy</span>
              <div style={{ marginTop: 4 }}>
                {data.test_accuracy ? (data.test_accuracy * 100).toFixed(1) + '%' : '—'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

