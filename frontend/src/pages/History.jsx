import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API } from '../api/client';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import Loader from '../components/Loader';
import VerdictBadge from '../components/VerdictBadge';
import Chip from '../components/Chip';

const esc = (s) => String(s || '');

export default function History() {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verdict, setVerdict] = useState('');
  const [source, setSource] = useState('');
  const [q, setQ] = useState('');

  const load = useCallback(
    async (v = verdict, s = source, search = q) => {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (v) params.set('verdict', v);
      if (s) params.set('source', s);
      if (search) params.set('q', search);
      try {
        const data = await API.getSubmissions('?' + params.toString());
        setItems(data.items || []);
      } catch (err) {
        setError(err.status === 401 ? 'Please sign in to view your submission history.' : err.message);
      } finally {
        setLoading(false);
      }
    },
    [verdict, source, q]
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    load();
  }, []); // eslint-disable-line

  const debouncedSearch = useCallback((fn, ms = 350) => {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), ms);
    };
  }, []);

  const handleSearch = debouncedSearch(() => load());

  if (!isAuthenticated) {
    return <Alert type="info">Please <Link to="/login">sign in</Link> to view your submission history.</Alert>;
  }

  return (
    <>
      <div className="page-head">
        <div className="breadcrumb">TruthLens / History</div>
        <h1 className="page-title">My Submissions</h1>
        <p className="page-desc">Every article you&apos;ve analyzed, pulled from the database.</p>
      </div>

      <div className="filter-bar">
        <select value={verdict} onChange={(e) => { setVerdict(e.target.value); load(e.target.value, source, q); }}>
          <option value="">All verdicts</option>
          <option value="REAL">REAL</option>
          <option value="FAKE">FAKE</option>
          <option value="UNCERTAIN">UNCERTAIN</option>
        </select>
        <select value={source} onChange={(e) => { setSource(e.target.value); load(verdict, e.target.value, q); }}>
          <option value="">All sources</option>
          <option value="text">Text</option>
          <option value="url">URL</option>
          <option value="csv">CSV</option>
        </select>
        <input
          type="text"
          placeholder="Search title / keywords…"
          style={{ minWidth: 220 }}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            handleSearch(verdict, source, e.target.value);
          }}
        />
        <div className="spacer"></div>
        <button
          className="btn btn-outline btn-sm"
          onClick={() => {
            setVerdict('');
            setSource('');
            setQ('');
            load('', '', '');
          }}
        >
          Clear Filters
        </button>
      </div>

      {error && <Alert type="error">{error}</Alert>}
      {loading && <Loader label="Loading submissions…" />}

      {!loading && !items.length && (
        <div className="empty-state">
          <i className="fa-regular fa-folder-open"></i>
          <h3>No submissions yet</h3>
          <p>
            Run an analysis on the <Link to="/analyze">Detector</Link> page — it will appear here.
          </p>
        </div>
      )}

      <div className="history-grid">
        {items.map((s) => (
          <div className="hist-card" key={s.id}>
            <div className="hc-top">
              <div className="hc-title">{esc(s.title)}</div>
              <VerdictBadge verdict={s.verdict} size />
            </div>
            <div className="hc-meta">
              <div>
                <i className="fa-solid fa-calendar"></i>
                {s.created_at ? new Date(s.created_at).toLocaleString() : '—'}
              </div>
              <div>
                <i className="fa-solid fa-tag"></i>
                {esc(s.source).toUpperCase()} · {s.word_count} words
              </div>
            </div>
            <div className={`conf-meter ${s.verdict.toLowerCase()}`}>
              <div className="meter-track">
                <div className="meter-fill" style={{ width: `${Math.round((s.confidence || 0) * 100)}%` }}></div>
              </div>
              <div className="meter-caption">
                <span>Fake {Math.round((s.fake_probability || 0) * 100)}%</span>
                <span>{Math.round((s.confidence || 0) * 100)}% conf.</span>
              </div>
            </div>
            <div>
              {(s.keywords || []).slice(0, 4).map((k) => (
                <Chip key={k}>{k}</Chip>
              ))}
            </div>
            <div className="hc-footer">
              <span className="hc-conf">Credibility {s.credibility}%</span>
              <Link className="btn btn-outline btn-sm" to={`/results?id=${s.id}`}>
                View
              </Link>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

