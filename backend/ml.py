"""
TruthLens v2.0 - Model-serving layer
------------------------------------
Loads the trained pipeline.pkl, runs real inference, produces
LIME-style explainability from the Logistic Regression coefficients,
and supports batch CSV analysis. Also stores prediction logs in the
database so Performance / Insights pages stay data-driven.
"""

import io
import json
import os
import pickle
import re

import pandas as pd

from db import SessionLocal, Submission
from text_analysis import analyze_sentiment, detect_clickbait, extract_keywords

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "pipeline.pkl")
META_PATH = os.path.join(BASE_DIR, "model_meta.json")

_model = None
_meta = None


def load_model():
    """Load the trained pipeline + metadata once (lazy singleton)."""
    global _model, _meta
    if _model is None:
        if os.path.exists(MODEL_PATH):
            with open(MODEL_PATH, "rb") as f:
                _model = pickle.load(f)
        if os.path.exists(META_PATH):
            with open(META_PATH, "r", encoding="utf-8") as f:
                _meta = json.load(f)
    return _model, _meta


def model_loaded():
    model, _ = load_model()
    return model is not None


def predict_proba(text):
    """Return (fake_prob, real_prob) from the real model."""
    model, _ = load_model()
    if model is None:
        return None, None
    proba = model.predict_proba([text])[0]
    # classes_: [0=REAL, 1=FAKE]
    real_prob = float(proba[0])
    fake_prob = float(proba[1])
    return fake_prob, real_prob


def explain_text(text, top_n=12):
    """
    LIME-style explanation using the Logistic Regression coefficients from
    inside the ensemble. Returns highlighted n-grams that push toward FAKE
    and toward REAL.
    """
    try:
        model, meta = load_model()
        if model is None:
            return {"fake_words": [], "real_words": [], "note": "Model not loaded."}

        logreg = model.named_steps["clf"].named_estimators_["logreg"]
        word_vec = model.named_steps["features"].transformer_list[0][1]
        coefs = logreg.coef_[0]
        vocab = word_vec.vocabulary_

        tokens = re.findall(r"[a-zA-Z][a-zA-Z\-']{2,}", text.lower())
        # also generate 2-grams for better phrase matching
        grams = set(tokens)
        for i in range(len(tokens) - 1):
            grams.add(f"{tokens[i]} {tokens[i+1]}")

        scored = []
        for g in grams:
            if g in vocab:
                scored.append((coefs[vocab[g]], g))

        fake_scored = sorted([s for s in scored if s[0] > 0], reverse=True)
        real_scored = sorted([s for s in scored if s[0] < 0])

        fake_words = [w for _, w in fake_scored[:top_n]]
        real_words = [w for _, w in real_scored[:top_n]]
        return {
            "fake_words": fake_words,
            "real_words": real_words,
            "note": "Highlighted terms with the strongest model weights in each direction.",
        }
    except Exception as exc:  # pragma: no cover
        return {"fake_words": [], "real_words": [], "note": f"Explainability unavailable: {exc}"}


def analyze_text(text, title="Untitled", source="text", url="", user_id=None, persist=True):
    """Run the full pipeline on raw text and return a result dict."""
    fake_prob, real_prob = predict_proba(text)
    if fake_prob is None:
        # Heuristic fallback if model is missing (keeps the system usable)
        from app_heuristics import heuristic_predict
        hp = heuristic_predict(text)
        fake_prob = hp["fake_probability"]
        real_prob = hp["real_probability"]

    verdict = "FAKE" if fake_prob >= 0.6 else ("REAL" if fake_prob <= 0.4 else "UNCERTAIN")
    confidence = max(fake_prob, real_prob)

    sentiment = analyze_sentiment(text)
    clickbait = detect_clickbait(text)
    keywords = extract_keywords(text, top_n=10)
    explanation = explain_text(text)

    words = text.split()
    word_count = len(words)
    credibility = round(real_prob * 100)

    result = {
        "success": True,
        "model_loaded": model_loaded(),
        "verdict": verdict,
        "fake_probability": round(fake_prob, 4),
        "real_probability": round(real_prob, 4),
        "confidence": round(confidence, 4),
        "credibility": credibility,
        "word_count": word_count,
        "sentiment": sentiment,
        "clickbait_score": round(clickbait["score"], 4),
        "clickbait_phrases": clickbait["phrases"],
        "keywords": keywords,
        "explainability": explanation,
    }

    if persist:
        store_submission(
            user_id=user_id, source=source, title=title, text=text, url=url, result=result
        )

    return result


def store_submission(user_id, source, title, text, url, result):
    """Persist a submission (and its prediction) to the database."""
    db = SessionLocal()
    try:
        sub = Submission(
            user_id=user_id,
            source=source,
            title=title[:500] if title else "Untitled",
            content=text[:50000] if text else "",
            url=url[:1000] if url else "",
            verdict=result["verdict"],
            fake_probability=result["fake_probability"],
            real_probability=result["real_probability"],
            confidence=result["confidence"],
            credibility=result["credibility"],
            sentiment_label=result["sentiment"]["label"],
            sentiment_confidence=result["sentiment"]["confidence"],
            clickbait_score=result["clickbait_score"],
            clickbait_phrases=json.dumps(result["clickbait_phrases"]),
            keywords=json.dumps(result["keywords"]),
            explainability=json.dumps(result["explainability"]),
            word_count=result["word_count"],
        )
        db.add(sub)
        db.commit()
        result["submission_id"] = sub.id
    finally:
        db.close()


def analyze_csv(file_storage, user_id):
    """
    Batch analysis from an uploaded CSV. Expects a 'text' (or 'content')
    column. Returns a list of per-row results + a summary.
    """
    try:
        df = pd.read_csv(io.BytesIO(file_storage.read()), encoding="utf-8", encoding_errors="ignore")
    except Exception as exc:
        raise ValueError(f"Could not parse CSV: {exc}")

    text_col = next((c for c in ("text", "content", "article") if c in df.columns), None)
    if text_col is None:
        raise ValueError("CSV must contain a 'text' (or 'content') column.")

    results = []
    for i, row in df.iterrows():
        text = str(row[text_col]).strip()
        if len(text) < 20:
            continue
        res = analyze_text(
            text,
            title=f"Batch #{i + 1}",
            source="csv",
            user_id=user_id,
            persist=True,
        )
        results.append(res)

    if not results:
        raise ValueError("No valid articles found in the CSV.")

    fake_count = sum(1 for r in results if r["verdict"] == "FAKE")
    return {
        "success": True,
        "total": len(results),
        "fake_count": fake_count,
        "real_count": len(results) - fake_count,
        "results": results,
    }

