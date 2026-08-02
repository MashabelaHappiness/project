/* ==========================================================================
   TruthLens v2.0 — API client
   Auth-aware fetch wrapper with token storage + 401 handling.
   ========================================================================== */

const API = (() => {
  const TOKEN_KEY = 'tl_access_token';
  const REFRESH_KEY = 'tl_refresh_token';
  const USER_KEY = 'tl_user';

  function getToken() { return localStorage.getItem(TOKEN_KEY); }
  function getRefreshToken() { return localStorage.getItem(REFRESH_KEY); }
  function getUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); }
    catch { return null; }
  }

  function setAuth(data) {
    if (data && data.access_token) {
      localStorage.setItem(TOKEN_KEY, data.access_token);
      if (data.refresh_token) localStorage.setItem(REFRESH_KEY, data.refresh_token);
      if (data.user) localStorage.setItem(USER_KEY, JSON.stringify(data.user));
    }
  }

  function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  }

  async function request(path, options = {}, isRetry = false) {
    const opts = { ...options };
    opts.headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };

    const token = getToken();
    if (token) opts.headers['Authorization'] = `Bearer ${token}`;

    let res;
    try {
      res = await fetch(path, opts);
    } catch (err) {
      throw new Error('Network error — is the backend running?');
    }

    // Try to refresh once on 401
    if (res.status === 401 && !isRetry && getRefreshToken()) {
      try {
        const newToken = await refreshToken();
        if (newToken) {
          opts.headers['Authorization'] = `Bearer ${newToken}`;
          return await request(path, opts, true);
        }
      } catch {
        clearAuth();
      }
    }

    let data = null;
    try { data = await res.json(); } catch { /* no body */ }

    if (!res.ok) {
      const msg = (data && data.error) || `Request failed (${res.status})`;
      const err = new Error(msg);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function refreshToken() {
    const token = getRefreshToken();
    if (!token) return Promise.reject(new Error('No refresh token'));
    return fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
    }).then(r => r.json()).then(data => {
      if (data && data.access_token) {
        localStorage.setItem(TOKEN_KEY, data.access_token);
        return data.access_token;
      }
      throw new Error('Refresh failed');
    });
  }

  // ---- API surface ----
  return {
    // Auth
    signup: (payload) => request('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
    login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
    resetPassword: (payload) => request('/api/auth/reset', { method: 'POST', body: JSON.stringify(payload) }),
    me: () => request('/api/auth/me', { method: 'GET' }),

    // Analysis
    detectText: (payload) => request('/api/detect', { method: 'POST', body: JSON.stringify(payload) }),
    detectUrl: (payload) => request('/api/detect-url', { method: 'POST', body: JSON.stringify(payload) }),
    detectBatch: (file) => {
      const fd = new FormData();
      fd.append('file', file);
      const token = getToken();
      return fetch('/api/detect-batch', {
        method: 'POST',
        body: fd,
        headers: token ? { 'Authorization': `Bearer ${token}` } : {},
      }).then(async res => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Batch analysis failed');
        return data;
      });
    },

    // Data
    getSubmissions: (params = '') => request(`/api/submissions${params}`, { method: 'GET' }),
    getSubmission: (id) => request(`/api/submissions/${id}`, { method: 'GET' }),
    submitFeedback: (payload) => request('/api/feedback', { method: 'POST', body: JSON.stringify(payload) }),

    // Public
    health: () => request('/api/health', { method: 'GET' }),
    stats: () => request('/api/stats', { method: 'GET' }),
    performance: () => request('/api/performance', { method: 'GET' }),
    insights: () => request('/api/insights', { method: 'GET' }),

    // Admin
    adminFlagged: () => request('/api/admin/flagged', { method: 'GET' }),
    adminUsers: () => request('/api/admin/users', { method: 'GET' }),
    adminRetrainFlag: (payload) => request('/api/admin/retrain-flag', { method: 'POST', body: JSON.stringify(payload) }),

    // Token helpers
    getToken,
    setAuth,
    clearAuth,
    getUser,
    refreshToken,
  };
})();

