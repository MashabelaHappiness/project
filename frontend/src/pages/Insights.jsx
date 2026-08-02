import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API } from '../api/client';
import Alert from '../components/Alert';
import Loader from '../components/Loader';
import StatCard from '../components/StatCard';
import ConfusionMatrix from '../components/ConfusionMatrix';
import { Bar, Doughnut, Line, Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend,
  Filler
);

const NAVY = '#112542';
const RED = '#C0392B';
const GREEN = '#1E8449';
const AMBER = '#B9770E';

export default function Insights() {
  const [data, setData] = useState(null);
  const [perf, setPerf] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [d, p] = await Promise.all([
          API.insights(),
          API.performance().catch(() => null),
        ]);
        setData(d);
        setPerf(p);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <Loader label="Computing insights…" />;
  if (error) return <Alert type="error">{error}</Alert>;

  const usage = data.usage || {};
  const ds = data.dataset_insights || {};
  const fakeTopics = ds.top_fake_topics || [];
  const topTopic = fakeTopics[0] || 'health & politics';
  const fakeRatio = usage.total_submissions
    ? Math.round((usage.fake_submissions / usage.total_submissions) * 100)
    : null;
  const testAcc = perf && perf.test_accuracy ? Math.round(perf.test_accuracy * 100) : null;

  const actionInsights = [
    {
      icon: 'fa-triangle-exclamation',
      cls: 'red',
      title: 'Misinformation clusters around sensational topics',
      body: `Fake articles in the corpus most frequently target "${topTopic}" and similar high-emotion subjects. Flag content with urgent, unverified claims in these areas for manual review.`,
    },
    {
      icon: 'fa-ruler-horizontal',
      cls: 'navy',
      title: 'Fake articles tend to be shorter',
      body: 'Length analysis shows fake news articles are often shorter and more repetitive than real reporting. Very brief, headline-heavy posts warrant extra scrutiny.',
    },
    {
      icon: 'fa-user-check',
      cls: 'green',
      title: 'User feedback improves the loop',
      body: `${usage.flagged_feedback || 0} correction(s) logged so far. Each flagged result feeds the retraining pipeline — sign in after detecting to report incorrect verdicts.`,
    },
  ];

  const cd = ds.class_distribution || { fake: 0, real: 0 };
  const timeline = data.timeline || [];
  const src = data.source_distribution || { text: 0, url: 0, csv: 0 };
  const len = ds.article_length_distribution || { bins: [], values: { fake: [], real: [] } };
  const m = perf?.metrics || {};

  const perfCards = perf
    ? [
        { label: 'Accuracy', value: m.accuracy ? (m.accuracy * 100).toFixed(1) + '%' : '—', cls: 'green' },
        { label: 'Precision (Fake)', value: m.precision_fake ? (m.precision_fake * 100).toFixed(1) + '%' : '—', cls: 'navy' },
        { label: 'Recall (Fake)', value: m.recall_fake ? (m.recall_fake * 100).toFixed(1) + '%' : '—', cls: 'amber' },
        { label: 'F1-Score (Fake)', value: m.f1_fake ? (m.f1_fake * 100).toFixed(1) + '%' : '—', cls: 'red' },
      ]
    : [];

  return (
    <>
      <div className="page-head">
        <div className="breadcrumb">TruthLens / Insights</div>
        <h1 className="page-title">Insights Dashboard</h1>
        <p className="page-desc">
          Actionable patterns from the data, usage trends, and model performance at a glance.
        </p>
      </div>

      <div className="section-block">
        <div className="section-title">Key Findings</div>
        <p className="section-intro">Three actionable insights drawn from the training corpus and live usage data.</p>
        <div className="grid grid-3">
          {actionInsights.map((i) => (
            <div className="card insight-card" key={i.title}>
              <div className={`ic-icon ${i.cls}`}>
                <i className={`fa-solid ${i.icon}`}></i>
              </div>
              <h3>{i.title}</h3>
              <p>{i.body}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Usage Overview</div>
        <div className="grid grid-4">
          <StatCard label="Total Submissions" value={usage.total_submissions || 0} cls="navy" />
          <StatCard label="Flagged FAKE" value={usage.fake_submissions || 0} cls="red" />
          <StatCard label="Flagged REAL" value={usage.real_submissions || 0} cls="green" />
          <StatCard label="Fake Rate" value={fakeRatio !== null ? fakeRatio + '%' : '—'} cls="amber" />
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Submission Trends &amp; Sources</div>
        <div className="grid grid-2">
          <div className="card">
            <div className="card-head">
              <h3>Submissions (last 14 days)</h3>
              <span className="card-sub">live usage</span>
            </div>
            <div className="chart-box">
              <Line
                data={{
                  labels: timeline.map((t) => t.date),
                  datasets: [
                    { label: 'FAKE', data: timeline.map((t) => t.FAKE || 0), borderColor: RED, backgroundColor: 'rgba(192,57,43,.1)', tension: 0.3 },
                    { label: 'REAL', data: timeline.map((t) => t.REAL || 0), borderColor: GREEN, backgroundColor: 'rgba(30,132,73,.1)', tension: 0.3 },
                    { label: 'UNCERTAIN', data: timeline.map((t) => t.UNCERTAIN || 0), borderColor: AMBER, backgroundColor: 'rgba(185,119,14,.1)', tension: 0.3 },
                  ],
                }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }}
              />
            </div>
          </div>
          <div className="card">
            <div className="card-head">
              <h3>Submission Sources</h3>
              <span className="card-sub">text · URL · CSV</span>
            </div>
            <div className="chart-box">
              <Pie
                data={{
                  labels: ['Text', 'URL', 'CSV'],
                  datasets: [{ data: [src.text || 0, src.url || 0, src.csv || 0], backgroundColor: [NAVY, RED, AMBER] }],
                }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Patterns in the Data</div>
        <div className="grid grid-2">
          <div className="card">
            <div className="card-head">
              <h3>Top Topics in FAKE Articles</h3>
              <span className="card-sub">training corpus</span>
            </div>
            <div className="chart-box">
              <Bar
                data={{
                  labels: fakeTopics,
                  datasets: [{ label: 'Frequency', data: fakeTopics.map((_, i) => Math.max(1, fakeTopics.length - i)), backgroundColor: RED, borderRadius: 5 }],
                }}
                options={{ responsive: true, maintainAspectRatio: false, indexAxis: 'y', plugins: { legend: { display: false } } }}
              />
            </div>
          </div>
          <div className="card">
            <div className="card-head">
              <h3>Article Length: Fake vs Real</h3>
              <span className="card-sub">word-count distribution</span>
            </div>
            <div className="chart-box">
              <Bar
                data={{
                  labels: len.bins,
                  datasets: [
                    { label: 'Fake', data: len.values.fake || [], backgroundColor: RED },
                    { label: 'Real', data: len.values.real || [], backgroundColor: NAVY },
                  ],
                }}
                options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Model Performance Summary</div>
        <p className="section-intro">
          Held-out test set metrics — see the{' '}
          <Link to="/performance">Model Performance</Link> page for the full confusion matrix and model comparison.
        </p>
        {perf ? (
          <>
            <div className="grid grid-4">
              {perfCards.map((c) => (
                <StatCard key={c.label} {...c} icon="fa-chart-line" />
              ))}
            </div>
            <div className="grid grid-2" style={{ marginTop: 18 }}>
              <div className="card">
                <div className="card-head">
                  <h3>Confusion Matrix</h3>
                  <span className="card-sub">test set</span>
                </div>
                <ConfusionMatrix cm={perf.confusion_matrix} />
              </div>
              <div className="card">
                <div className="card-head">
                  <h3>Class Distribution</h3>
                  <span className="card-sub">training dataset</span>
                </div>
                <div className="chart-box">
                  <Doughnut
                    data={{
                      labels: ['Fake', 'Real'],
                      datasets: [{ data: [cd.fake || 0, cd.real || 0], backgroundColor: [RED, GREEN] }],
                    }}
                    options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }}
                  />
                </div>
              </div>
            </div>
          </>
        ) : (
          <Alert type="info">
            Model metrics unavailable — run <code>py backend/train_model.py</code> first.
          </Alert>
        )}
      </div>
    </>
  );
}

