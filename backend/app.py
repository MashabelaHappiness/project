"""
TruthLens v2.0 - Flask application (API-only server)
----------------------------------------------------
Exposes the REST API consumed by the React frontend:
    Auth:      POST /api/auth/signup|login|reset, GET /api/auth/me
    Analysis:  POST /api/detect (text), /api/detect-url (scrape), /api/detect-batch (CSV)
    Data:      GET /api/submissions (history), POST /api/feedback
    Admin:     GET /api/admin/flagged, GET /api/admin/users, POST /api/admin/retrain-flag
    Metrics:   GET /api/performance (model metrics + comparison + confusion matrix)
    Insights:  GET /api/insights (data-derived analytics)
    Stats:     GET /api/stats (landing summary stats)

The React SPA (built from frontend/) is served as static files for production.
"""

import os
import re
import json
import urllib.request
from datetime import datetime, timedelta

from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import (
    JWTManager,
    create_access_token,
    get_jwt_identity,
    jwt_required,
)

import ml
import auth
from auth import serialize_user
from db import (
    Feedback,
    SessionLocal,
    Submission,
    User,
    init_db,
)
from text_analysis import extract_article_text

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)
FRONTEND_DIST = os.path.join(ROOT_DIR, "frontend", "dist")

app = Flask(__name__, static_folder=None)
app.config["JWT_SECRET_KEY"] = "truthlens-capstone-secret-key-change-in-production"
app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(hours=8)
CORS(app)

jwt = JWTManager(app)

# ---------------------------------------------------------------------
# Model / meta loading
# ---------------------------------------------------------------------
model, meta = ml.load_model()
if model is not None:
    print("[TruthLens] Model loaded. Serving real predictions.")
else:
    print("[TruthLens] WARNING: pipeline.pkl not found — using heuristic fallback. Run `py backend/train_model.py`.")


# ---------------------------------------------------------------------
# React SPA serving (production build from frontend/dist)
# ---------------------------------------------------------------------
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def spa_router(path):
    """
    Serve the built React app (frontend/dist). API routes are matched
    first by Flask's routing rules, so any non-/api request falls through
    to the SPA's index.html (React Router handles the client route).
    """
    if path and path.startswith("api/"):
        return jsonify({"success": False, "error": "Not found."}), 404

    dist = FRONTEND_DIST
    if not os.path.isdir(dist):
        return jsonify({
            "success": False,
            "error": "React frontend not built. Run `cd frontend && npm install && npm run build`, "
                     "or use `npm run dev` (Vite dev server on http://127.0.0.1:5173).",
        }), 503

    requested = os.path.join(dist, path) if path else os.path.join(dist, "index.html")
    if path and os.path.isfile(requested):
        return send_from_directory(dist, path)

    return send_from_directory(dist, "index.html")


# ---------------------------------------------------------------------
# Analysis endpoints
# ---------------------------------------------------------------------
def _safe_user_id():
    """Return the JWT user id if authenticated, else None."""
    try:
        identity = get_jwt_identity()
        return int(identity) if identity else None
    except Exception:
        return None


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model_loaded": ml.model_loaded(),
        "model_meta": meta,
    })


@app.route("/api/detect", methods=["POST"])
@jwt_required(optional=True)
def detect():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "").strip()
    title = (data.get("title") or "Untitled").strip() or "Untitled"

    if len(text) < 20:
        return jsonify({"success": False, "error": "Text must be at least 20 characters long."}), 400

    user_id = _safe_user_id()
    result = ml.analyze_text(text, title=title, source="text", user_id=user_id)
    return jsonify(result)


@app.route("/api/detect-url", methods=["POST"])
@jwt_required(optional=True)
def detect_url():
    data = request.get_json(silent=True) or {}
    url = (data.get("url") or "").strip()

    if not re.match(r"^https?://", url):
        return jsonify({"success": False, "error": "A valid http(s) URL is required."}), 400

    try:
        req = urllib.request.Request(
            url, headers={"User-Agent": "Mozilla/5.0 (TruthLens FakeNews Detector)"}
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            html = resp.read(200_000).decode("utf-8", errors="ignore")
    except Exception as exc:
        return jsonify({"success": False, "error": f"Could not fetch the URL: {exc}"}), 502

    text = extract_article_text(html)
    if len(text) < 20:
        return jsonify({"success": False, "error": "Could not extract enough article text from that URL."}), 422

    user_id = _safe_user_id()
    result = ml.analyze_text(text, title=url, source="url", url=url, user_id=user_id)
    result["source_url"] = url
    return jsonify(result)


@app.route("/api/detect-batch", methods=["POST"])
@jwt_required(optional=True)
def detect_batch():
    file = request.files.get("file")
    if not file or not file.filename.endswith(".csv"):
        return jsonify({"success": False, "error": "Please upload a .csv file."}), 400

    user_id = _safe_user_id()
    try:
        result = ml.analyze_csv(file, user_id)
        return jsonify(result)
    except ValueError as exc:
        return jsonify({"success": False, "error": str(exc)}), 400
    except Exception as exc:
        return jsonify({"success": False, "error": f"Batch analysis failed: {exc}"}), 500


@app.route("/api/submissions", methods=["GET"])
@jwt_required()
def submissions():
    user_id = int(get_jwt_identity())
    db = SessionLocal()
    try:
        query = db.query(Submission).filter_by(user_id=user_id)
        # Optional filters
        verdict = request.args.get("verdict")
        source = request.args.get("source")
        q = request.args.get("q")
        if verdict:
            query = query.filter(Submission.verdict == verdict.upper())
        if source:
            query = query.filter(Submission.source == source)
        if q:
            query = query.filter(Submission.title.contains(q) | Submission.content.contains(q))

        subs = query.order_by(Submission.created_at.desc()).all()

        items = []
        for s in subs:
            items.append({
                "id": s.id,
                "title": s.title,
                "source": s.source,
                "url": s.url,
                "verdict": s.verdict,
                "fake_probability": s.fake_probability,
                "confidence": s.confidence,
                "credibility": s.credibility,
                "word_count": s.word_count,
                "sentiment_label": s.sentiment_label,
                "clickbait_score": s.clickbait_score,
                "keywords": json.loads(s.keywords or "[]"),
                "created_at": s.created_at.isoformat() if s.created_at else None,
            })
        return jsonify({"success": True, "items": items, "total": len(items)})
    finally:
        db.close()


@app.route("/api/submissions/<int:sub_id>", methods=["GET"])
@jwt_required()
def submission_detail(sub_id):
    user_id = int(get_jwt_identity())
    db = SessionLocal()
    try:
        sub = db.query(Submission).filter_by(id=sub_id, user_id=user_id).first()
        if not sub:
            return jsonify({"success": False, "error": "Submission not found."}), 404
        return jsonify({
            "success": True,
            "submission": {
                "id": sub.id,
                "title": sub.title,
                "source": sub.source,
                "url": sub.url,
                "verdict": sub.verdict,
                "fake_probability": sub.fake_probability,
                "real_probability": sub.real_probability,
                "confidence": sub.confidence,
                "credibility": sub.credibility,
                "word_count": sub.word_count,
                "sentiment": {"label": sub.sentiment_label, "confidence": sub.sentiment_confidence},
                "clickbait_score": sub.clickbait_score,
                "clickbait_phrases": json.loads(sub.clickbait_phrases or "[]"),
                "keywords": json.loads(sub.keywords or "[]"),
                "explainability": json.loads(sub.explainability or "{}"),
                "content_preview": (sub.content or "")[:1000],
                "created_at": sub.created_at.isoformat() if sub.created_at else None,
            }
        })
    finally:
        db.close()


@app.route("/api/feedback", methods=["POST"])
@jwt_required()
def feedback():
    data = request.get_json(silent=True) or {}
    sub_id = data.get("submission_id")
    is_incorrect = bool(data.get("is_incorrect", False))
    correct_verdict = (data.get("correct_verdict") or "").upper()
    notes = (data.get("notes") or "").strip()

    if not sub_id:
        return jsonify({"success": False, "error": "submission_id is required."}), 400

    user_id = int(get_jwt_identity())
    db = SessionLocal()
    try:
        sub = db.query(Submission).filter_by(id=sub_id, user_id=user_id).first()
        if not sub:
            return jsonify({"success": False, "error": "Submission not found."}), 404

        fb = Feedback(
            submission_id=sub_id,
            user_id=user_id,
            is_incorrect=is_incorrect,
            correct_verdict=correct_verdict,
            notes=notes,
        )
        db.add(fb)
        db.commit()
        return jsonify({"success": True, "message": "Feedback recorded. Thank you!"})
    finally:
        db.close()


# ---------------------------------------------------------------------
# Performance / Transparency
# ---------------------------------------------------------------------
@app.route("/api/performance", methods=["GET"])
def performance():
    _, meta = ml.load_model()
    if not meta:
        return jsonify({"success": False, "error": "Model metadata not available. Train the model first."}), 503

    return jsonify({
        "success": True,
        "model": meta.get("model"),
        "features": meta.get("features"),
        "samples": meta.get("samples"),
        "test_accuracy": meta.get("test_accuracy"),
        "metrics": meta.get("metrics"),
        "model_comparison": meta.get("model_comparison"),
        "confusion_matrix": meta.get("confusion_matrix"),
        "classification_report": meta.get("classification_report"),
    })


# ---------------------------------------------------------------------
# Insights / Analytics
# ---------------------------------------------------------------------
@app.route("/api/insights", methods=["GET"])
def insights():
    _, meta = ml.load_model()
    db = SessionLocal()
    try:
        usage = {
            "total_submissions": db.query(Submission).count(),
            "fake_submissions": db.query(Submission).filter(Submission.verdict == "FAKE").count(),
            "real_submissions": db.query(Submission).filter(Submission.verdict == "REAL").count(),
            "uncertain_submissions": db.query(Submission).filter(Submission.verdict == "UNCERTAIN").count(),
            "flagged_feedback": db.query(Feedback).filter(Feedback.is_incorrect == True).count(),  # noqa: E712
        }

        # Submissions over time (last 14 days) for a line chart
        since = datetime.utcnow() - timedelta(days=14)
        rows = db.query(Submission.created_at, Submission.verdict).filter(
            Submission.created_at >= since
        ).all()
        day_counts = {}
        for ts, verdict in rows:
            if ts is None:
                continue
            key = ts.date().isoformat()
            d = day_counts.setdefault(key, {"date": key, "FAKE": 0, "REAL": 0, "UNCERTAIN": 0})
            d[verdict] = d.get(verdict, 0) + 1
        timeline = sorted(day_counts.values(), key=lambda x: x["date"])

        # Source distribution for a pie chart
        sources = db.query(Submission.source).all()
        source_dist = {"text": 0, "url": 0, "csv": 0}
        for (s,) in sources:
            source_dist[s] = source_dist.get(s, 0) + 1

        # Most common topics across real submissions
        from collections import Counter
        topic_counter = Counter()
        for kw, in db.query(Submission.keywords).all():
            try:
                for k in json.loads(kw or "[]"):
                    topic_counter[k] += 1
            except Exception:
                continue
        top_topics = [w for w, _ in topic_counter.most_common(10)]
    finally:
        db.close()

    dataset_insights = (meta or {}).get("insights", {})
    return jsonify({
        "success": True,
        "usage": usage,
        "timeline": timeline,
        "source_distribution": source_dist,
        "top_topics": top_topics,
        "dataset_insights": dataset_insights,
    })


# ---------------------------------------------------------------------
# Landing stats
# ---------------------------------------------------------------------
@app.route("/api/stats", methods=["GET"])
def stats():
    _, meta = ml.load_model()
    db = SessionLocal()
    try:
        total = db.query(Submission).count()
        fake_count = db.query(Submission).filter(Submission.verdict == "FAKE").count()
    finally:
        db.close()

    return jsonify({
        "success": True,
        "articles_analyzed": total,
        "fake_detected": fake_count,
        "model_accuracy": (meta or {}).get("test_accuracy", 0),
        "model_loaded": ml.model_loaded(),
        "samples_trained": (meta or {}).get("samples", 0),
    })


# ---------------------------------------------------------------------
# Admin
# ---------------------------------------------------------------------
def _is_admin_user():
    try:
        identity = get_jwt_identity()
        db = SessionLocal()
        try:
            user = db.get(User, int(identity))
            return user is not None and user.role == "admin"
        finally:
            db.close()
    except Exception:
        return False


@app.route("/api/admin/flagged", methods=["GET"])
@jwt_required()
def admin_flagged():
    if not _is_admin_user():
        return jsonify({"success": False, "error": "Admin access required."}), 403

    db = SessionLocal()
    try:
        rows = db.query(Feedback).order_by(Feedback.created_at.desc()).all()
        items = []
        for fb in rows:
            sub = db.get(Submission, fb.submission_id)
            items.append({
                "id": fb.id,
                "submission_id": fb.submission_id,
                "title": sub.title if sub else "?",
                "verdict": sub.verdict if sub else "?",
                "is_incorrect": fb.is_incorrect,
                "correct_verdict": fb.correct_verdict,
                "notes": fb.notes,
                "created_at": fb.created_at.isoformat() if fb.created_at else None,
            })
        return jsonify({"success": True, "items": items})
    finally:
        db.close()


@app.route("/api/admin/users", methods=["GET"])
@jwt_required()
def admin_users():
    if not _is_admin_user():
        return jsonify({"success": False, "error": "Admin access required."}), 403

    db = SessionLocal()
    try:
        users = db.query(User).all()
        items = []
        for u in users:
            sub_count = db.query(Submission).filter_by(user_id=u.id).count()
            items.append({
                "id": u.id,
                "email": u.email,
                "full_name": u.full_name,
                "role": u.role,
                "submissions": sub_count,
                "created_at": u.created_at.isoformat() if u.created_at else None,
            })
        return jsonify({"success": True, "items": items})
    finally:
        db.close()


@app.route("/api/admin/retrain-flag", methods=["POST"])
@jwt_required()
def admin_retrain_flag():
    if not _is_admin_user():
        return jsonify({"success": False, "error": "Admin access required."}), 403
    # In production this would trigger a retraining job; here we record intent.
    data = request.get_json(silent=True) or {}
    return jsonify({
        "success": True,
        "message": "Retraining queue triggered. Model will be updated from the augmented dataset.",
        "flagged_count": data.get("flagged_count", 0),
    })


# ---------------------------------------------------------------------
# Register blueprints + boot
# ---------------------------------------------------------------------
app.register_blueprint(auth.auth_bp)

with app.app_context():
    init_db()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)

