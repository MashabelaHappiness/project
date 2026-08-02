import React from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="landing-page">
      <div className="landing-page-backdrop"></div>
      <div className="landing-page-overlay"></div>
      <div className="landing-page-grid"></div>

      <header className="landing-nav">
        <Link to="/" className="landing-nav-logo">
          Fake News Detector
        </Link>
        <nav className="landing-nav-links">
          <Link to="/">Home</Link>
          <Link to="/detector">Detector</Link>
          <Link to="/insights">Insights</Link>
          <Link to="/methodology">About</Link>
        </nav>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-inner">
          <div className="landing-eyebrow">
            AI-powered misinformation screening for media, researchers, and curious readers
          </div>
          <h1 className="landing-title">Fake News Detector</h1>
          <p className="landing-tagline">Detect misinformation using AI-powered analysis.</p>
          <p className="landing-desc">
            Paste article text, headline, or a news URL and receive a transparent credibility verdict with
            confidence scoring, explainability signals, and a smart alert for suspicious content.
          </p>

          <div className="landing-actions">
            <Link to="/detector" className="btn btn-primary btn-lg landing-cta-btn">
              <i className="fa-solid fa-microscope"></i> Try the Detector
            </Link>
            <Link to="/methodology" className="btn btn-outline btn-lg landing-secondary-btn">
              See how it works
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

