import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { API } from '../api/client';
import Alert from '../components/Alert';
import Loader from '../components/Loader';
import VerdictBadge from '../components/VerdictBadge';
import ConfidenceMeter from '../components/ConfidenceMeter';
import Chip from '../components/Chip';

export default function Results() {
  const [params] = useSearchParams();
  const id = params.get('id');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [s, setS] = useState(null);

  useEffect(() => {
    if (!id) {
      setError('No submission specified.');
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const data = await API.getSubmission(id);
        setS(data.submission);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  if (loading) return <Loader label="Loading result…" />;

  if (error) {
    return (
      <>
        <Alert type="error">{error}</Alert>
        {!id && (
          <Link className="btn btn-outline" to="/history">
            Go to History
          </Link>
        )}
      </>
    );
  }

  if (!s) return null;
  const expl = s.explainability || {};

  return (
    <>
      <div className="page-head">
        <div className="breadcrumb">TruthLens / Results</div>
        <h1 className="page-title">Analysis Result</h1>
        <p className="page-desc">Detailed breakdown of a previously saved submission.</p>
      </div>

      <div className="card">
        <div className="result-hero">
          <div>
            <VerdictBadge verdict={s.verdict} />
            <ConfidenceMeter verdict={s.verdict} confidence={s.confidence} />
          </div>
          <div className="hero-metrics">
            <div className="hero-metric">
              <div className="hm-value">{Math.round((s.confidence || 0) * 100)}%</div>
              <div className="hm-label">Confidence</div>
            </div>
            <div className="hero-metric">
              <div className="hm-value">{s.credibility}%</div>
              <div className="hm-label">Credibility</div>
            </div>
            <div className="hero-metric">
              <div className="hm-value">{s.word_count}</div>
              <div className="hm-label">Words</div>
            </div>
          </div>
        </div>

        <div className="grid grid-2" style={{ marginTop: 18 }}>
          <div className="card" style={{ padding: 16 }}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>Submission</h3>
            <p style={{ fontSize: 14 }}>
              <strong>{s.title}</strong>
            </p>
            <p style={{ fontSize: 13, color: 'var(--gray-500)', marginTop: 6 }}>
              Source: <span>{s.source}</span> · Submitted{' '}
              <span>{s.created_at ? new Date(s.created_at).toLocaleString() : '—'}</span>
            </p>
            <p style={{ fontSize: 13, color: 'var(--gray-700)', marginTop: 10, lineHeight: 1.6 }}>
              {s.content_preview || '—'}
              {s.content_preview ? '…' : ''}
            </p>
          </div>
          <div className="card" style={{ padding: 16 }}>
            <h3 style={{ fontSize: 15, marginBottom: 8 }}>NLP Insights</h3>
            <div style={{ display: 'grid', gap: 8, fontSize: 14 }}>
              <div>
                <span className="stat-label">Sentiment</span> <strong>{s.sentiment?.label || '—'}</strong>
              </div>
              <div>
                <span className="stat-label">Clickbait Score</span>{' '}
                <strong>{Math.round((s.clickbait_score || 0) * 100)}%</strong>
              </div>
              <div>
                <span className="stat-label">Key Topics</span>
                <div style={{ marginTop: 6 }}>
                  {s.keywords?.length ? s.keywords.map((k) => <Chip key={k}>{k}</Chip>) : '—'}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="explain-block">
          <h3 style={{ fontSize: 15, marginBottom: 12 }}>Explainability</h3>
          <div className="chip-group">
            <span className="cg-label">
              <i className="fa-solid fa-arrow-up" style={{ color: 'var(--red)' }}></i> Push toward FAKE
            </span>
            <div>
              {expl.fake_words?.length ? expl.fake_words.map((w) => <Chip tone="fake" key={w}>{w}</Chip>) : '—'}
            </div>
          </div>
          <div className="chip-group">
            <span className="cg-label">
              <i className="fa-solid fa-arrow-down" style={{ color: 'var(--green)' }}></i> Push toward REAL
            </span>
            <div>
              {expl.real_words?.length ? expl.real_words.map((w) => <Chip tone="real" key={w}>{w}</Chip>) : '—'}
            </div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <Link className="btn btn-outline" to="/history">
          <i className="fa-solid fa-arrow-left"></i> Back to History
        </Link>
      </div>
    </>
  );
}

