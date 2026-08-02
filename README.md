# TruthLens — AI Fake News Detection System (Capstone)

A full-stack, **React (SPA) + Flask REST API** fake news detection system.
TruthLens analyzes news articles (pasted text, URLs, or CSV batches) using a
trained **TF-IDF + soft-voting ensemble** model served through a Flask REST API,
with a **SQLite database** for persistence, JWT authentication, user roles,
explainable predictions, and data-driven analytics pages.

The frontend was converted from server-rendered Jinja templates to a modern
**React** application built with **Vite + React Router + Chart.js**.

---

## Features

### Backend (API-only Flask server)
- **Real ML model** — TF-IDF word (1–2) + character (3–5) n-grams → Logistic
  Regression + Multinomial NB + SGD soft-voting ensemble (~96% test accuracy)
- **Model comparison** — Logistic Regression, Linear SVM, MLP, Ensemble evaluated
  on the same held-out test set
- **Full metrics** — accuracy, precision, recall, F1 (FAKE class), confusion matrix
- **Explainability** — LIME-style term highlighting from the real model coefficients
- **Persistent database** — SQLite via SQLAlchemy: `users`, `submissions`, `feedback`
- **JWT authentication** — signup / login / password reset, user & admin roles
- **Batch analysis** — CSV upload with per-row predictions
- **Feedback loop** — users can flag incorrect results for future retraining
- **Data-driven pages** — performance metrics, usage stats, and insights are computed
  from the actual model metadata + database, not hardcoded

### Frontend (React SPA)
| Page | Route | Purpose |
|------|-------|---------|
| Home | `/` | Value proposition, CTAs |
| Login | `/login` | Sign in (demo: `demo@truthlens.dev / demo123`) |
| Signup | `/signup` | Create an account |
| Reset | `/reset` | Reset password |
| Analyze | `/analyze` | Text / URL / CSV submission → real prediction |
| Results | `/results?id=N` | Detailed saved result with explainability |
| History | `/history` | Filterable/searchable submission history |
| Performance | `/performance` | Metrics, confusion matrix, model comparison chart |
| Insights | `/insights` | Data-derived charts (topics, class, trends, sources, length) |
| Methodology | `/methodology` | CRISP-DM, dataset, architecture, evaluation |
| Admin | `/admin` | Flagged results, user management, retraining trigger |

Design language: navy `#112542` identity, red `#C0392B` (FAKE) / green `#1E8449`
(REAL), white/light-gray content, Inter typography, numbered academic section
headings, collapsible left sidebar, fully responsive.

---

## Project Structure

```
project/
├── backend/                # Flask REST API (no templates)
│   ├── app.py              # Flask API: all /api/* endpoints + SPA static serving
│   ├── auth.py             # JWT auth blueprint
│   ├── db.py               # SQLAlchemy models + SQLite engine
│   ├── ml.py               # Model-serving layer + explainability + batch
│   ├── text_analysis.py    # Sentiment, clickbait, keywords, HTML→text
│   ├── app_heuristics.py   # Fallback predictor when model file is missing
│   ├── train_model.py      # Downloads data, trains & compares models
│   ├── seed.py             # Creates admin/demo users + sample submissions
│   ├── requirements.txt
│   ├── pipeline.pkl        # (generated) trained model
│   ├── model_meta.json     # (generated) metrics, comparison, confusion matrix
│   └── truthlens.db        # (generated) SQLite database
├── frontend/               # React app (Vite)
│   ├── index.html
│   ├── vite.config.js      # dev proxy: /api → http://127.0.0.1:5000
│   ├── package.json
│   └── src/
│       ├── main.jsx        # entry: BrowserRouter + AuthProvider + ToastProvider
│       ├── App.jsx         # route table
│       ├── api/client.js   # JWT-aware API client
│       ├── context/        # AuthContext, ToastContext
│       ├── components/     # Layout, Alert, Loader, VerdictBadge, ConfidenceMeter,
│       │                   # StatCard, ConfusionMatrix, Chip
│       ├── pages/          # Home, Login, Signup, Reset, Analyze, Results, History,
│       │                   # Performance, Insights, Methodology, Admin
│       ├── styles/style.css
│       └── assets/         # landing-bg.png
└── tests/                  # pytest suite (API-level)
```

---

## Quick Start

### 1. Backend (API server)

```bash
# From the project root

py -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS / Linux

pip install -r backend/requirements.txt

# Train the model (optional — downloads ~30 MB dataset)
py backend/train_model.py

# Seed the database (admin + demo users, sample submissions)
py backend/seed.py

# Start the API server on http://127.0.0.1:5000
py backend/app.py
```

### 2. Frontend (React dev server)

```bash
cd frontend
npm install
npm run dev                     # http://127.0.0.1:5173
```

The Vite dev server proxies `/api` requests to Flask on port 5000, so the app
works out of the box.

### 3. Production build (Flask serves the built SPA)

```bash
cd frontend
npm run build                   # outputs frontend/dist
```

Then just run `py backend/app.py` — Flask will serve the built React app from
`frontend/dist` at `http://127.0.0.1:5000`.

---

## Demo Accounts (created by the seeder)

- Regular user: `demo@truthlens.dev` / `demo123`
- Administrator: `admin@truthlens.dev` / `admin123`

---

## API Summary

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/signup` | — | Create account |
| POST | `/api/auth/login` | — | Sign in (returns JWT) |
| POST | `/api/auth/reset` | — | Reset password |
| GET | `/api/auth/me` | ✅ | Current user |
| POST | `/api/detect` | optional | Analyze article text |
| POST | `/api/detect-url` | optional | Scrape URL & analyze |
| POST | `/api/detect-batch` | optional | CSV batch analysis |
| GET | `/api/submissions` | ✅ | User's submission history (filterable) |
| GET | `/api/submissions/<id>` | ✅ | Submission detail |
| POST | `/api/feedback` | ✅ | Flag result as incorrect |
| GET | `/api/performance` | — | Model metrics + comparison + confusion matrix |
| GET | `/api/insights` | — | Data-derived analytics |
| GET | `/api/stats` | — | Landing summary stats |
| GET | `/api/admin/flagged` | admin | Flagged feedback list |
| GET | `/api/admin/users` | admin | User list |
| POST | `/api/admin/retrain-flag` | admin | Trigger retraining queue |

### Example

```bash
curl -X POST http://127.0.0.1:5000/api/detect \
  -H "Content-Type: application/json" \
  -d '{"text":"Scientists confirm miracle cure hidden by big pharma! You won'"'"'t believe this shocking secret!"}'
```

---

## Testing

```bash
cd tests
py -m pytest
```

---

## Notes

- **Fallback mode**: if `pipeline.pkl` is missing, the API transparently falls
  back to a heuristic predictor (still functional, marked as fallback).
- **Security**: this is an academic capstone. The JWT secret and password reset
  flow are simplified for demonstration. Use a proper secret manager + email
  verification for production deployment.
- **Database**: SQLite is used for zero-config persistence; the SQLAlchemy models
  are portable to PostgreSQL/MySQL with a connection-string change.

