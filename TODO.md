# TruthLens — React Frontend Conversion

## Build Status

- [x] 1. Convert Flask backend to API-only server (serve React build in prod)
- [x] 2. Scaffold Vite + React app in `frontend/`
- [x] 3. Port API client (`api.js`) to ES module
- [x] 4. Auth + Toast contexts (JWT state, notifications)
- [x] 5. Shared Layout (collapsible sidebar, topbar, user menu)
- [x] 6. Reusable components (Alert, Loader, VerdictBadge, ConfidenceMeter, StatCard, ConfusionMatrix, Chip)
- [x] 7. Pages: Home, Login, Signup, Reset
- [x] 8. Pages: Analyze (text / URL / CSV batch), Results, History
- [x] 9. Pages: Performance, Insights, Methodology, Admin
- [x] 10. Copy design system CSS + landing image into React
- [x] 11. Update README with React run instructions
- [ ] 12. Remove old `templates/` and `static/` directories (pending approval)
- [ ] 13. Install deps + build + verify all routes work end-to-end (requires Node.js)

## To Run

```bash
# Backend (API only)
py -m venv .venv
.venv\Scripts\activate
pip install -r backend/requirements.txt
py backend/train_model.py      # optional — trains pipeline.pkl
py backend/seed.py             # admin/demo users
py backend/app.py              # API on http://127.0.0.1:5000

# Frontend (React) — requires Node.js + npm
cd frontend
npm install
npm run dev                    # http://127.0.0.1:5173 (proxies /api to 5000)
# or
npm run build                  # outputs frontend/dist served by Flask
```

## Notes

- Node.js is not installed on the current system. Install Node.js v18+ from https://nodejs.org
- After `npm install && npm run dev`, the React dev server runs on port 5173 with API proxy to Flask on 5000
- For production: `npm run build` creates `frontend/dist/` which Flask will serve automatically
- Old `templates/` and `static/` directories can be removed once the React build is verified
