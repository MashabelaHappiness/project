import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { API } from '../api/client';

const NAV_SECTIONS = [
  {
    label: 'Workspace',
    items: [
      { to: '/', label: 'Home', icon: 'fa-house', end: true },
      { to: '/analyze', label: 'Detector', icon: 'fa-microscope' },
      { to: '/history', label: 'History', icon: 'fa-clock-rotate-left' },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/insights', label: 'Insights', icon: 'fa-chart-pie' },
      { to: '/performance', label: 'Model Performance', icon: 'fa-chart-line' },
    ],
  },
  {
    label: 'Platform',
    items: [
      { to: '/methodology', label: 'About', icon: 'fa-book-open' },
      { to: '/admin', label: 'Admin Panel', icon: 'fa-user-shield', adminOnly: true },
    ],
  },
];

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const showToast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('tl_sidebar_collapsed') === '1');
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  const isLanding = location.pathname === '/';

  useEffect(() => {
    document.body.classList.toggle('sidebar-collapsed', collapsed);
    document.body.classList.toggle('landing-page-body', isLanding);
    localStorage.setItem('tl_sidebar_collapsed', collapsed ? '1' : '0');
    return () => {
      document.body.classList.remove('landing-page-body');
      document.body.classList.remove('sidebar-collapsed');
    };
  }, [collapsed, isLanding]);

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    showToast('Signed out.');
    setTimeout(() => navigate('/'), 400);
  };

  const handleNotifications = async () => {
    try {
      const data = await API.stats();
      showToast(
        `Model accuracy: ${Math.round((data.model_accuracy || 0) * 100)}% · Articles analyzed: ${data.articles_analyzed || 0}`
      );
    } catch {
      showToast('Unable to load notifications.', true);
    }
  };

  const initials = (user?.full_name || user?.email || 'G').charAt(0).toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="logo">
            <i className="fa-solid fa-shield-halved"></i>
          </div>
          <div>
            <div className="brand-name">TruthLens</div>
            <div className="brand-sub">Fake News Detection</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {NAV_SECTIONS.map((section) => (
            <React.Fragment key={section.label}>
              <div className="nav-label">{section.label}</div>
              {section.items.map((item) => {
                if (item.adminOnly && !isAdmin) return null;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  >
                    <i className={`fa-solid ${item.icon}`}></i>
                    <span className="nav-text">{item.label}</span>
                  </NavLink>
                );
              })}
            </React.Fragment>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="version">v2.0 · React</span>
          <span>NLP · TF-IDF · Ensemble</span>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="sidebar-toggle" aria-label="Toggle sidebar" onClick={() => setCollapsed((c) => !c)}>
            <i className="fa-solid fa-bars"></i>
          </button>
          <div className="topbar-title">TruthLens</div>

          <div className="topbar-actions">
            <button className="btn-icon" aria-label="Notifications" title="Notifications" onClick={handleNotifications}>
              <i className="fa-regular fa-bell"></i>
            </button>

            <div className="user-menu" ref={dropdownRef}>
              <button className="user-btn" onClick={(e) => { e.stopPropagation(); setMenuOpen((o) => !o); }}>
                <span className="user-avatar">{initials}</span>
                <span className="user-name">{user?.full_name || user?.email || 'Guest'}</span>
                <i className="fa-solid fa-chevron-down caret"></i>
              </button>
              <div className={`user-dropdown ${menuOpen ? 'open' : ''}`}>
                <div className="ud-head">
                  <div className="ud-name">{user?.full_name || 'Guest'}</div>
                  <div className="ud-email">{user?.email || 'Not signed in'}</div>
                </div>
                {user ? (
                  <button onClick={handleLogout}>
                    <i className="fa-solid fa-power-off"></i> Sign Out
                  </button>
                ) : (
                  <>
                    <Link to="/history">
                      <i className="fa-solid fa-clock-rotate-left"></i> My Submissions
                    </Link>
                    <Link to="/login">
                      <i className="fa-solid fa-right-to-bracket"></i> Sign In
                    </Link>
                    <Link to="/signup">
                      <i className="fa-solid fa-user-plus"></i> Create Account
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="content">
          <Outlet />
        </main>

        <footer className="app-footer">
          <span>TruthLens v2.0 — NCOS736 Capstone · Sol Plaatje University</span>
          <span>For educational use · Not a certified fact-checking service</span>
        </footer>
      </div>
    </div>
  );
}

