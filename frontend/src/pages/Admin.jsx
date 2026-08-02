import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { API } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Alert from '../components/Alert';
import Loader from '../components/Loader';
import VerdictBadge from '../components/VerdictBadge';
import Chip from '../components/Chip';

const esc = (s) => String(s || '');

export default function Admin() {
  const { isAuthenticated, isAdmin } = useAuth();
  const showToast = useToast();
  const [flagged, setFlagged] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const [f, u] = await Promise.all([API.adminFlagged(), API.adminUsers()]);
        setFlagged(f.items || []);
        setUsers(u.items || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [isAuthenticated, isAdmin]);

  const handleRetrain = async () => {
    try {
      await API.adminRetrainFlag({ flagged_count: flagged.length });
      showToast('Retraining queue triggered.');
    } catch (err) {
      showToast(err.message, true);
    }
  };

  if (!isAuthenticated) {
    return (
      <Alert type="info">
        Please <Link to="/login">sign in</Link> as an administrator.
      </Alert>
    );
  }

  if (!isAdmin) {
    return <Alert type="error">Admin access required.</Alert>;
  }

  if (loading) return <Loader label="Loading admin data…" />;
  if (error) return <Alert type="error">{error}</Alert>;

  return (
    <>
      <div className="page-head">
        <div className="breadcrumb">TruthLens / Admin</div>
        <h1 className="page-title">Admin Panel</h1>
        <p className="page-desc">
          Manage flagged results, review user feedback, and trigger retraining. Admin access required.
        </p>
      </div>

      <div className="section-block">
        <div className="section-title">
          <span className="sec-num">1</span> Flagged Results / Feedback
        </div>
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Submission</th>
                  <th>Model Verdict</th>
                  <th>Incorrect?</th>
                  <th>Correct Verdict</th>
                  <th>Notes</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {flagged.length ? (
                  flagged.map((f) => (
                    <tr key={f.id}>
                      <td>{f.id}</td>
                      <td>{esc(f.title)}</td>
                      <td>
                        <VerdictBadge verdict={f.verdict} size />
                      </td>
                      <td>{f.is_incorrect ? 'Yes' : 'No'}</td>
                      <td>{f.correct_verdict || '—'}</td>
                      <td>{esc(f.notes)}</td>
                      <td>{f.created_at ? new Date(f.created_at).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} style={{ color: 'var(--gray-500)' }}>
                      No flagged feedback yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="form-actions" style={{ marginTop: 16 }}>
            <button className="btn btn-red btn-sm" onClick={handleRetrain}>
              <i className="fa-solid fa-rotate"></i> Trigger Retraining
            </button>
          </div>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">
          <span className="sec-num">2</span> User Management
        </div>
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th className="num">Submissions</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.length ? (
                  users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.id}</td>
                      <td>{esc(u.full_name)}</td>
                      <td>{esc(u.email)}</td>
                      <td>
                        <Chip tone={u.role === 'admin' ? 'fake' : 'navy'}>{u.role}</Chip>
                      </td>
                      <td className="num">{u.submissions}</td>
                      <td>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} style={{ color: 'var(--gray-500)' }}>
                      No users.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

