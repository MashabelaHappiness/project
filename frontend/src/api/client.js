// TruthLens v2.0 — React API client (JWT-aware fetch wrapper).

const TOKEN_KEY = 'tl_access_token';
const REFRESH_KEY = 'tl_refresh_token';
const USER_KEY = 'tl_user';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const getRefreshToken = () => localStorage.getItem(REFRESH_KEY);

export function getUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) || 'null');
  } catch {
    return null;
  }
}

export function setAuth(data) {
  if (data && data.access_token) {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    if (data.refresh_token) localStorage.setItem(REFRESH_KEY, data.refresh_token);
    if (data.user) localStorage.setItem(USER_KEY, JSON.stringify(data.user));
  }
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
}

async function refreshToken() {
  const token = getRefreshToken();
  if (!token) throw new Error('No refresh token');
  const res = await fetch('/api/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  if (data && data.access_token) {
    localStorage.setItem(TOKEN_KEY, data.access_token);
    return data.access_token;
  }
  throw new Error('Refresh failed');
}

async function request(path, options = {}, isRetry = false) {
  const opts = { ...options };
  opts.headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const token = getToken();
  if (token) opts.headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(path, opts);
  } catch {
    throw new Error('Network error — is the backend running?');
  }

  // Attempt a single token refresh on 401.
  if (res.status === 401 && !isRetry && getRefreshToken()) {
    try {
      const newToken = await refreshToken();
      if (newToken) {
        opts.headers.Authorization = `Bearer ${newToken}`;
        return await request(path, opts, true);
      }
    } catch {
      clearAuth();
    }
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* no body */
  }

  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

// ---- API surface ----
export const API = {
  // Auth
  signup: (payload) => request('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  resetPassword: (payload) => request('/api/auth/reset', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/auth/me', { method: 'GET' }),

  // Analysis
  detectText: (payload) => request('/api/detect', { method: 'POST', body: JSON.stringify(payload) }),
  detectUrl: (payload) => request('/api/detect-url', { method: 'POST', body: JSON.stringify(payload) }),
  detectBatch: async (file) => {
    const fd = new FormData();
    fd.append('file', file);
    const token = getToken();
    const res = await fetch('/api/detect-batch', {
      method: 'POST',
      body: fd,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Batch analysis failed');
    return data;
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
};

export { request, refreshToken };

