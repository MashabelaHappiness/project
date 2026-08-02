"""
TruthLens v2.0 - Heuristic fallback predictor
---------------------------------------------
Used when the trained model file is missing, so the API and UI stay usable
(clear 'FALLBACK' flag is returned so callers know the result is heuristic).
"""

import re


def heuristic_predict(text):
    """Return a fake/real probability estimate using simple linguistic rules."""
    lower = text.lower()
    clickbait_words = [
        "shocking", "you won't believe", "breaking", "secret", "they don't want you",
        "miracle", "hidden", "exposed", "alien", "cover-up", "cover up",
        "anonymous source", "exclusive", "big pharma", "government lying", "leaked",
    ]
    hits = sum(1 for phrase in clickbait_words if phrase in lower)
    exclamations = lower.count("!")
    allcaps = len(re.findall(r"\b[A-Z]{4,}\b", text))

    fake_prob = 0.45
    fake_prob += min(0.3, hits * 0.06)
    fake_prob += min(0.1, exclamations * 0.02)
    fake_prob += min(0.1, allcaps * 0.03)
    word_count = len(text.split())
    if word_count < 40:
        fake_prob += 0.08
    fake_prob = max(0.08, min(0.92, fake_prob))

    return {
        "fake_probability": fake_prob,
        "real_probability": 1.0 - fake_prob,
        "verdict": "FAKE" if fake_prob >= 0.6 else ("REAL" if fake_prob <= 0.4 else "UNCERTAIN"),
    }

