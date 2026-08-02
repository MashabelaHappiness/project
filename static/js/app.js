/* ==========================================================================
   TruthLens v2.0 — Shared application logic
   Sidebar toggle, user menu, auth state, toast, notifications.
   ========================================================================== */

(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // ---------------- Toast ----------------
  let toastTimer;
  function showToast(msg, isError = false) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.className = isError ? 'toast-error' : '';
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  // ---------------- Sidebar ----------------
  function initSidebar() {
    const toggle = $('#sidebarToggle');
    if (!toggle) return;
    const collapsed = localStorage.getItem('tl_sidebar_collapsed') === '1';
    if (collapsed) document.body.classList.add('sidebar-collapsed');
    toggle.addEventListener('click', () => {
      document.body.classList.toggle('sidebar-collapsed');
      localStorage.setItem('tl_sidebar_collapsed', document.body.classList.contains('sidebar-collapsed') ? '1' : '0');
    });
  }

  // ---------------- User menu ----------------
  function initUserMenu() {
    const btn = $('#userBtn');
    const dropdown = $('#userDropdown');
    if (!btn || !dropdown) return;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      dropdown.classList.toggle('open');
    });
    document.addEventListener('click', (e) => {
      if (!dropdown.contains(e.target)) dropdown.classList.remove('open');
    });
  }

  // ---------------- Auth state rendering ----------------
  function renderAuthState() {
    const user = API.getUser();
    const nameEl = $('#userName');
    const avatarEl = $('#userAvatar');
    const udName = $('#udName');
    const udEmail = $('#udEmail');
    const loginLink = $('#udLoginLink');
    const signupLink = $('#udSignupLink');
    const logoutBtn = $('#udLogout');
    const adminLink = $('#adminLink');

    if (user) {
      if (nameEl) nameEl.textContent = user.full_name || user.email || 'User';
      if (avatarEl) avatarEl.textContent = (user.full_name || user.email || 'U').charAt(0).toUpperCase();
      if (udName) udName.textContent = user.full_name || 'User';
      if (udEmail) udEmail.textContent = user.email || '';
      if (loginLink) loginLink.style.display = 'none';
      if (signupLink) signupLink.style.display = 'none';
      if (logoutBtn) logoutBtn.style.display = 'flex';
      if (adminLink && user.role === 'admin') adminLink.style.display = 'flex';
    } else {
      if (logoutBtn) logoutBtn.style.display = 'none';
      if (adminLink) adminLink.style.display = 'none';
    }

    // Highlight active nav item
    const page = window.APP_PAGE || 'home';
    $$('.nav-item').forEach(el => {
      el.classList.toggle('active', el.dataset.nav === page);
    });
  }

  // ---------------- Notifications ----------------
  function initNotifications() {
    const btn = $('#notifBtn');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      try {
        const data = await API.stats();
        const msg = `Model accuracy: ${Math.round((data.model_accuracy || 0) * 100)}% · Articles analyzed: ${data.articles_analyzed || 0}`;
        showToast(msg);
      } catch {
        showToast('Unable to load notifications.', true);
      }
    });
  }

  // ---------------- Logout ----------------
  function initLogout() {
    const btn = $('#udLogout');
    if (!btn) return;
    btn.addEventListener('click', () => {
      API.clearAuth();
      showToast('Signed out.');
      setTimeout(() => window.location.href = '/', 600);
    });
  }

  // ---------------- Init ----------------
  document.addEventListener('DOMContentLoaded', () => {
    initSidebar();
    initUserMenu();
    initLogout();
    initNotifications();
    renderAuthState();
  });

  window.TruthLens = { showToast, API };
})();

