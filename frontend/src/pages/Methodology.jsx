import React from 'react';
import StatCard from '../components/StatCard';

const CRISP_STEPS = [
  {
    n: 1,
    title: 'Business Understanding',
    body: 'Misinformation spreads quickly online. The goal is to give readers and analysts a fast, transparent credibility check before content is shared.',
  },
  {
    n: 2,
    title: 'Data Understanding',
    body: 'A public dataset of 6,000+ labeled articles (half real, half fake) is explored to understand vocabulary, length, and class balance.',
  },
  {
    n: 3,
    title: 'Data Preparation',
    body: 'Text is cleaned, tokenized, and vectorized using TF-IDF word and character n-grams — the numeric representation the model learns from.',
  },
  {
    n: 4,
    title: 'Modeling',
    body: 'Several classifiers are trained and compared: Logistic Regression, Multinomial Naive Bayes, and SGD — combined in a soft-voting ensemble. The best performer is deployed.',
  },
  {
    n: 5,
    title: 'Evaluation',
    body: 'Models are measured on a held-out test set with accuracy, precision, recall, and F1 — with the confusion matrix on the Insights and Performance pages.',
  },
  {
    n: 6,
    title: 'Deployment',
    body: 'The best pipeline is served through a REST API with a web application, persistent database, and a user feedback loop for future retraining.',
  },
];

const LITERATURE = [
  {
    title: 'Content-based features dominate.',
    body: 'TF-IDF and n-gram representations remain strong baselines for text classification tasks (Zhang et al., 2018; Pérez-Rosas et al., 2018), especially when labeled training data is available.',
  },
  {
    title: 'Ensemble methods improve robustness.',
    body: 'Combining multiple linear classifiers via soft voting reduces variance and improves generalisation on imbalanced or noisy news corpora (Shu et al., 2017).',
  },
  {
    title: 'Explainability matters for trust.',
    body: 'Users are more likely to act on a credibility score when they can see which terms influenced the verdict (Ribeiro et al., 2016 — LIME-inspired coefficient analysis used in TruthLens).',
  },
  {
    title: 'Fake news has stylistic signatures.',
    body: 'Sensational language, clickbait phrasing, and shorter article length are consistent markers across multiple datasets (Horne & Adali, 2017; Gravanis et al., 2019).',
  },
];

const ARCHITECTURE = [
  ['Input', 'Raw article text (min. 20 characters)'],
  ['Word Features', 'TF-IDF, 1–2 word n-grams, max 30,000 features'],
  ['Character Features', 'TF-IDF, 3–5 character n-grams (captures spelling/style)'],
  ['Classifiers', 'Logistic Regression · Multinomial Naive Bayes · SGD'],
  ['Combination', 'Soft voting (probability averaging)'],
  ['Output', 'Fake probability → REAL / FAKE / UNCERTAIN verdict + confidence'],
];

export default function Methodology() {
  return (
    <>
      <div className="page-head">
        <div className="breadcrumb">TruthLens / About</div>
        <h1 className="page-title">About &amp; Methodology</h1>
        <p className="page-desc">
          Project context, research foundations, CRISP-DM process, dataset details, and team information.
        </p>
      </div>

      <div className="section-block">
        <div className="section-title">Project Context</div>
        <div className="card">
          <p style={{ color: 'var(--gray-700)', lineHeight: 1.7, marginBottom: 12 }}>
            <strong>TruthLens</strong> is a fake news detection system developed as the capstone project for{' '}
            <strong>NCOS736 — Advanced Data Analytics</strong> at <strong>Sol Plaatje University</strong> (STICS
            programme). It applies natural language processing and machine learning to help users assess the credibility
            of online news articles before sharing them.
          </p>
          <p style={{ color: 'var(--gray-700)', lineHeight: 1.7 }}>
            The system follows the <strong>CRISP-DM</strong> methodology and is designed as an educational demonstration
            — not a certified fact-checking service. Predictions should be treated as a first-pass signal, always
            verified against trusted primary sources.
          </p>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Methodology: CRISP-DM</div>
        <div className="card">
          {CRISP_STEPS.map((step) => (
            <div className="crisp-step" key={step.n}>
              <div className="cs-num">{step.n}</div>
              <div>
                <div className="cs-title">{step.title}</div>
                <div className="cs-body">{step.body}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Literature Review</div>
        <div className="card">
          <p style={{ color: 'var(--gray-700)', fontSize: 14, lineHeight: 1.7, marginBottom: 14 }}>
            Fake news detection is a well-studied NLP problem. Key findings from the literature that informed this
            project:
          </p>
          <ul className="lit-list">
            {LITERATURE.map((lit) => (
              <li key={lit.title}>
                <strong>{lit.title}</strong> {lit.body}
              </li>
            ))}
          </ul>
          <p style={{ marginTop: 14, fontSize: 13, color: 'var(--gray-500)' }}>
            Full references available in the project report. Dataset: Fake and Real News (Kaggle, 2017).
          </p>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Dataset</div>
        <div className="grid grid-3">
          <StatCard label="Articles" value="6,335" sub="Labeled fake & real" icon="fa-database" />
          <StatCard label="Balanced" value="~50/50" sub="Fake vs real split" cls="red" icon="fa-scale-balanced" />
          <StatCard label="Split" value="80/20" sub="Train · test (stratified)" cls="green" icon="fa-tags" />
        </div>
        <div className="card" style={{ marginTop: 18 }}>
          <p style={{ color: 'var(--gray-700)', fontSize: 14, lineHeight: 1.7 }}>
            The training data comes from the public <em>"Fake and Real News Dataset"</em> on Kaggle — 6,335 articles
            collected from legitimate news outlets and known fake-news sources. Articles are split 80/20 stratified into
            training and test sets so reported metrics reflect performance on unseen content.
          </p>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Model Architecture</div>
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Layer</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {ARCHITECTURE.map((row) => (
                  <tr key={row[0]}>
                    <td>{row[0]}</td>
                    <td>{row[1]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Team &amp; Course</div>
        <div className="grid grid-2">
          <div className="card">
            <h3 style={{ marginBottom: 10 }}>
              <i className="fa-solid fa-graduation-cap" style={{ color: 'var(--navy-600)' }}></i> Course
            </h3>
            <p style={{ color: 'var(--gray-700)', fontSize: 14, lineHeight: 1.7 }}>
              <strong>NCOS736 — Advanced Data Analytics</strong>
              <br />
              School of Technology, Innovation and Computer Sciences (STICS)
              <br />
              Sol Plaatje University · Kimberley, South Africa
              <br />
              Academic Year 2025/2026
            </p>
          </div>
          <div className="card">
            <h3 style={{ marginBottom: 10 }}>
              <i className="fa-solid fa-users" style={{ color: 'var(--navy-600)' }}></i> Project Team
            </h3>
            <p style={{ color: 'var(--gray-700)', fontSize: 14, lineHeight: 1.7 }}>
              Developed as a group capstone project under the NCOS736 programme. Update this section with your team
              member names and student numbers.
            </p>
          </div>
        </div>
      </div>

      <div className="section-block">
        <div className="section-title">Disclaimer</div>
        <div className="card" style={{ borderLeft: '4px solid var(--amber)' }}>
          <p style={{ color: 'var(--gray-700)', fontSize: 14, lineHeight: 1.7 }}>
            TruthLens is an <strong>educational demonstration</strong>, not a certified fact-checking service. Model
            predictions should be treated as a <em>first-pass signal</em> — always verify critical information against
            multiple trusted, primary sources before drawing conclusions.
          </p>
        </div>
      </div>
    </>
  );
}

