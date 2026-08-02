import React, { useRef, useState } from 'react';
import { API } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import VerdictBadge from '../components/VerdictBadge';
import ConfidenceMeter from '../components/ConfidenceMeter';
import Chip from '../components/Chip';
import Loader from '../components/Loader';

const FAKE_SAMPLE =
  "BREAKING: Scientists have CONFIRMED that a secret miracle cure for all diseases exists and the government is hiding it! Anonymous experts claim big pharma is suppressing this incredible discovery to protect their profits. You won't believe what they found! Share this before they delete it!";
const REAL_SAMPLE =
  "Scientists at the University of Cambridge published a peer-reviewed study in Nature examining the long-term effects of dietary habits on cardiovascular health. The research tracked more than ten thousand participants over twelve years and found a correlation between balanced nutrition and reduced risk of heart disease. The authors emphasized that their findings are observational rather than causal.";

export default function Analyze() {
  const { isAuthenticated } = useAuth();
  const [tab, setTab] = useState('text');
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [csvName, setCsvName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [batch, setBatch] = useState(null);
  const [feedbackVerdict, setFeedbackVerdict] = useState('REAL');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const fileInputRef = useRef(null);

  const clearAlerts = () => {
    setError('');
    setFeedbackMsg('');
  };

  const runAnalyze = async (fn) => {
    clearAlerts();
    setLoading(true);
    setResult(null);
    setBatch(null);
    try {
      const data = await fn();
      if (data.results) setBatch(data);
      else setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const analyzeText = () => {
    if (text.trim().length < 20) {
      setError('Please enter at least 20 characters of article text.');
      return;
    }
    runAnalyze(() => API.detectText({ text: text.trim(), title: title.trim() || 'Untitled' }));
  };

  const analyzeUrl = () => {
    if (!/^https?:\/\/.+\..+/.test(url.trim())) {
      setError('Enter a valid URL starting with http(s)://');
      return;
    }
    runAnalyze(() => API.detectUrl({ url: url.trim() }));
  };

  const analyzeCsv = () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError('Please choose a CSV file.');
      return;
    }
    runAnalyze(() => API.detectBatch(file));
  };

  const submitFeedback = async () => {
    if (!result?.submission_id) {
      setError('Sign in and re-run the analysis to submit feedback.');
      return;
    }
    try {
      await API.submitFeedback({
        submission_id: result.submission_id,
        is_incorrect: true,
        correct_verdict: feedbackVerdict,
        notes: 'User flagged result as incorrect.',
      });
      setFeedbackMsg('Feedback recorded. Thank you!');
    } catch (err) {
      setError(err.message);
    }
  };

  const expl = result?.explainability || {};

  return (
    <>
      <div className="page-head">
        <div className="breadcrumb">TruthLens / Detector</div>
        <h1 className="page-title">Fake News Detector</h1>
        <p className="page-desc">
          Paste article text or enter a URL, then run the trained NLP model. Results include a verdict,
          confidence score, and the key factors behind the decision.
        </p>
      </div>

      {/* 1. Input */}
      <div className="section-block">
        <div className="section-title">
          <span className="sec-num">1</span> Submission Source
        </div>
        <div className="card">
          <div className="tabs">
            <button className={`tab ${tab === 'text' ? 'active' : ''}`} onClick={() => setTab('text')}>
              <i className="fa-solid fa-paste"></i> Paste Text
            </button>
            <button className={`tab ${tab === 'url' ? 'active' : ''}`} onClick={() => setTab('url')}>
              <i className="fa-solid fa-link"></i> Analyze URL
            </button>
            <button className={`tab ${tab === 'csv' ? 'active' : ''}`} onClick={() => setTab('csv')}>
              <i className="fa-solid fa-file-csv"></i> Batch CSV
            </button>
          </div>

          {error && <Alert type="error">{error}</Alert>}
          {feedbackMsg && <Alert type="success">{feedbackMsg}</Alert>}

          {tab === 'text' && (
            <div>
              <div className="form-group">
                <label className="form-label" htmlFor="titleInput">
                  Title <span className="req">*</span>
                </label>
                <input
                  className="form-control"
                  type="text"
                  id="titleInput"
                  placeholder="Article headline or label"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="textInput">
                  Article Text <span className="req">*</span>
                </label>
                <textarea
                  className="form-control"
                  id="textInput"
                  placeholder="Paste the full article content here… (at least 20 characters)"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                ></textarea>
                <div className="form-hint">
                  <span>{text.length}</span> characters ·{' '}
                  <button
                    type="button"
                    className="btn-ghost-link"
                    onClick={() => {
                      setText(FAKE_SAMPLE);
                      setTitle('Sample: Suspicious miracle-cure story');
                    }}
                  >
                    Load fake sample
                  </button>{' '}
                  ·{' '}
                  <button
                    type="button"
                    className="btn-ghost-link"
                    onClick={() => {
                      setText(REAL_SAMPLE);
                      setTitle('Sample: Cambridge diet study');
                    }}
                  >
                    Load real sample
                  </button>
                </div>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary btn-lg" onClick={analyzeText} disabled={loading}>
                  <i className="fa-solid fa-microscope"></i> Analyze
                </button>
              </div>
            </div>
          )}

          {tab === 'url' && (
            <div>
              <div className="form-group">
                <label className="form-label" htmlFor="urlInput">
                  Article URL <span className="req">*</span>
                </label>
                <input
                  className="form-control"
                  type="url"
                  id="urlInput"
                  placeholder="https://example.com/news/article"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
                <div className="form-hint">TruthLens will fetch the page, extract the article text, and run the model.</div>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary btn-lg" onClick={analyzeUrl} disabled={loading}>
                  <i className="fa-solid fa-cloud-arrow-down"></i> Analyze
                </button>
              </div>
            </div>
          )}

          {tab === 'csv' && (
            <div>
              <div className="form-group">
                <label className="form-label">
                  CSV File <span className="req">*</span>
                </label>
                <div
                  className="file-drop"
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) {
                      const dt = new DataTransfer();
                      dt.items.add(f);
                      fileInputRef.current.files = dt.files;
                      setCsvName(f.name);
                    }
                  }}
                >
                  <i className="fa-solid fa-cloud-arrow-up"></i>
                  <div className="fd-title">Click to choose a CSV</div>
                  <div>
                    Expects a <code>text</code> (or <code>content</code>) column
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12, color: 'var(--gray-500)' }}>
                    Selected: <span>{csvName || 'none'}</span>
                  </div>
                </div>
                <input
                  type="file"
                  id="csvInput"
                  accept=".csv"
                  style={{ display: 'none' }}
                  ref={fileInputRef}
                  onChange={(e) => setCsvName(e.target.files?.[0]?.name || '')}
                />
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" onClick={analyzeCsv} disabled={loading}>
                  <i className="fa-solid fa-layer-group"></i> Analyze Batch
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 2. Results */}
      <div className="section-block">
        <div className="section-title">
          <span className="sec-num">2</span> Analysis Result
        </div>

        {loading && <Loader label="Running the NLP model…" />}

        {result && (
          <div className="card">
            <div className="result-hero">
              <div>
                <VerdictBadge verdict={result.verdict} />
                <ConfidenceMeter
                  verdict={result.verdict}
                  confidence={result.confidence}
                  leftLabel="Real"
                  rightLabel="Fake"
                />
              </div>
              <div className="hero-metrics">
                <div className="hero-metric">
                  <div className="hm-value">{Math.round((result.confidence || 0) * 100)}%</div>
                  <div className="hm-label">Confidence</div>
                </div>
                <div className="hero-metric">
                  <div className="hm-value">{result.credibility}%</div>
                  <div className="hm-label">Credibility</div>
                </div>
                <div className="hero-metric">
                  <div className="hm-value">{result.word_count}</div>
                  <div className="hm-label">Words</div>
                </div>
              </div>
            </div>

            <div className="grid grid-4" style={{ marginTop: 18 }}>
              <div className="card" style={{ padding: 14 }}>
                <div className="stat-label">Sentiment</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>{result.sentiment?.label || '—'}</div>
                <div className="stat-sub" style={{ fontSize: 12 }}>
                  {result.sentiment ? `${Math.round(result.sentiment.confidence * 100)}% confidence` : '—'}
                </div>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <div className="stat-label">Clickbait Score</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>{Math.round((result.clickbait_score || 0) * 100)}%</div>
                <div className="stat-sub" style={{ fontSize: 12 }}>
                  {result.clickbait_phrases?.length ? result.clickbait_phrases.join(', ') : 'None detected'}
                </div>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <div className="stat-label">Key Topics</div>
                <div style={{ marginTop: 6 }}>
                  {result.keywords?.length
                    ? result.keywords.map((k) => <Chip key={k}>{k}</Chip>)
                    : '—'}
                </div>
              </div>
              <div className="card" style={{ padding: 14 }}>
                <div className="stat-label">Model Status</div>
                <div style={{ fontWeight: 700, marginTop: 4 }}>
                  {result.model_loaded ? 'Trained model active' : 'Heuristic fallback'}
                </div>
                <div className="stat-sub" style={{ fontSize: 12 }}>
                  {result.submission_id ? `Saved #${result.submission_id}` : 'Not saved (sign in)'}
                </div>
              </div>
            </div>

            <div className="explain-block">
              <h3 style={{ fontSize: 15, marginBottom: 12 }}>
                3. Why this verdict?{' '}
                <span style={{ fontWeight: 400, fontSize: 13, color: 'var(--gray-500)' }}>
                  (terms with strongest model weights)
                </span>
              </h3>
              <div className="chip-group">
                <span className="cg-label">
                  <i className="fa-solid fa-arrow-up" style={{ color: 'var(--red)' }}></i> Push toward FAKE
                </span>
                <div className="chip-list">
                  {expl.fake_words?.length ? expl.fake_words.map((w) => <Chip tone="fake" key={w}>{w}</Chip>) : '—'}
                </div>
              </div>
              <div className="chip-group">
                <span className="cg-label">
                  <i className="fa-solid fa-arrow-down" style={{ color: 'var(--green)' }}></i> Push toward REAL
                </span>
                <div className="chip-list">
                  {expl.real_words?.length ? expl.real_words.map((w) => <Chip tone="real" key={w}>{w}</Chip>) : '—'}
                </div>
              </div>
            </div>

            <div className="card" style={{ marginTop: 18, background: 'var(--gray-50)' }}>
              <h3 style={{ fontSize: 15, marginBottom: 10 }}>4. Flag This Result</h3>
              <p style={{ fontSize: 13, color: 'var(--gray-500)', marginBottom: 12 }}>
                Think the model got it wrong? Report it — feedback feeds the retraining loop.
              </p>
              <div className="form-actions">
                <select
                  className="form-control"
                  style={{ width: 'auto' }}
                  value={feedbackVerdict}
                  onChange={(e) => setFeedbackVerdict(e.target.value)}
                  disabled={!result.submission_id}
                >
                  <option value="REAL">Correct verdict: REAL</option>
                  <option value="FAKE">Correct verdict: FAKE</option>
                  <option value="UNCERTAIN">Correct verdict: UNCERTAIN</option>
                </select>
                <button
                  className="btn btn-red btn-sm"
                  onClick={submitFeedback}
                  disabled={!result.submission_id}
                >
                  <i className="fa-solid fa-paper-plane"></i> Submit Feedback
                </button>
              </div>
            </div>
          </div>
        )}

        {batch && (
          <div className="card">
            <div className="card-head">
              <h3>Batch Analysis Summary</h3>
              <span className="card-sub">
                {batch.total} analyzed · {batch.fake_count} fake · {batch.real_count} real
              </span>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Title</th>
                    <th>Verdict</th>
                    <th className="num">Confidence</th>
                    <th className="num">Fake %</th>
                  </tr>
                </thead>
                <tbody>
                  {batch.results.map((r, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>Batch #{i + 1}</td>
                      <td>
                        <VerdictBadge verdict={r.verdict} size />
                      </td>
                      <td className="num">{Math.round(r.confidence * 100)}%</td>
                      <td className="num">{Math.round(r.fake_probability * 100)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {!isAuthenticated && !result && !batch && !loading && (
          <Alert type="info">Tip: Sign in to save your analyses to history.</Alert>
        )}
      </div>
    </>
  );
}

