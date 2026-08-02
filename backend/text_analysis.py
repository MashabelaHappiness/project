"""
TruthLens — Lightweight NLP helpers used by the Flask API.
Provides sentiment scoring, clickbait detection, keyword extraction,
and a simple HTML->text extractor (no external parser dependency).
"""

import re
from collections import Counter

# ---------------------------------------------------------------
# Sentiment analysis (lexicon-based)
# ---------------------------------------------------------------
POSITIVE_WORDS = {
    "good", "great", "excellent", "amazing", "win", "wins", "success", "successful",
    "cure", "confirmed", "better", "best", "miracle", "happy", "hope", "hopeful",
    "improve", "improves", "boost", "benefit", "positive", "achievement", "breakthrough",
    "peace", "agreement", "recover", "growth", "progress", "innovation", "celebrate",
}
NEGATIVE_WORDS = {
    "fake", "false", "lie", "lies", "lying", "shocking", "dead", "death", "dies",
    "risk", "risks", "threat", "threats", "crisis", "exposed", "cover", "war", "killed",
    "kills", "attack", "attackers", "corrupt", "fraud", "scandal", "danger", "dangerous",
    "disaster", "failure", "fails", "worst", "hate", "violence", "pandemic", "collapse",
}


def analyze_sentiment(text):
    """Return {'label': 'POSITIVE'|'NEGATIVE'|'NEUTRAL', 'confidence': float}"""
    words = re.findall(r"[a-zA-Z']+", text.lower())
    pos = sum(1 for w in words if w in POSITIVE_WORDS)
    neg = sum(1 for w in words if w in NEGATIVE_WORDS)

    if pos > neg:
        ratio = neg / pos if pos else 0
        confidence = 0.55 + 0.4 * (1 - ratio)
        return {"label": "POSITIVE", "confidence": round(min(confidence, 0.96), 4)}
    if neg > pos:
        ratio = pos / neg if neg else 0
        confidence = 0.55 + 0.4 * (1 - ratio)
        return {"label": "NEGATIVE", "confidence": round(min(confidence, 0.96), 4)}

    total = pos + neg
    confidence = 0.5 + total * 0.05
    return {"label": "NEUTRAL", "confidence": round(min(confidence, 0.75), 4)}


# ---------------------------------------------------------------
# Clickbait detection
# ---------------------------------------------------------------
CLICKBAIT_PHRASES = [
    "you won't believe", "you wont believe", "shocking", "breaking", "secret",
    "they don't want you", "they dont want you", "miracle", "hidden", "exposed",
    "alien", "cover-up", "cover up", "anonymous source", "exclusive", "big pharma",
    "government lying", "leaked", "this is huge", "doctors hate", "what happens next",
    "one weird trick", "number 1", "the truth about", "never seen before", "wow",
    "mind-blowing", "mindblowing", "unbelievable", "must read", "share before",
    "delete this", "censored", "banned", "they deleted", "nobody is talking",
]


def detect_clickbait(text):
    """Return {'score': float, 'phrases': [str,...]}"""
    lower = text.lower()
    phrases = [p for p in CLICKBAIT_PHRASES if p in lower]

    allcaps = len(re.findall(r"\b[A-Z]{3,}\b", text))
    exclamations = text.count("!")

    score = len(phrases) * 0.2 + allcaps * 0.05 + exclamations * 0.04
    return {"score": round(min(score, 1.0), 4), "phrases": phrases[:8]}


# ---------------------------------------------------------------
# Keyword extraction (frequency-based)
# ---------------------------------------------------------------
STOPWORDS = set(
    """a about after all also am an and any are as at be because been before being
    between both but by can could did do does doing down during each few for from
    further had has have having he her here hers herself him himself his how i if in
    into is it its itself just me more most my myself no nor not now of off on once
    only or other our ours ourselves out over own same she should so some such than
    that the their theirs them themselves then there these they this those through
    to too under until up very was we were what when where which while who whom why
    will with you your yours yourself yourselves are was were would could should can
    may might must shall""".split()
)


def extract_keywords(text, top_n=10):
    """Return the most frequent content words."""
    words = re.findall(r"[a-zA-Z]{4,}", text.lower())
    counter = Counter(w for w in words if w not in STOPWORDS)
    return [word for word, _ in counter.most_common(top_n)]


# ---------------------------------------------------------------
# HTML -> plain text extraction (for URL analysis)
# ---------------------------------------------------------------
def extract_article_text(html):
    """Crude but dependency-free HTML-to-text extractor."""
    # Remove scripts and styles
    html = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", html, flags=re.DOTALL | re.IGNORECASE)
    # Replace common block tags with newlines so paragraphs are separated
    html = re.sub(r"<(p|div|br|h[1-6]|li|section|article)[^>]*>", "\n", html, flags=re.IGNORECASE)
    # Strip all remaining tags
    text = re.sub(r"<[^>]+>", " ", html)
    # Decode common entities
    text = text.replace("&amp;", "&").replace("&nbsp;", " ")
    text = text.replace("\u0026quot;", '"').replace("\u0026#39;", "'")
    text = text.replace("\u0026lt;", "<").replace("\u0026gt;", ">")
    # Collapse whitespace
    text = re.sub(r"\s+", " ", text).strip()
    return text

