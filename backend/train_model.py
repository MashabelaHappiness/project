"""
TruthLens v2.0 - Model training script
--------------------------------------
Downloads a public fake-news dataset, trains and evaluates MULTIPLE models
(Logistic Regression, Linear SVM, MLP, and a soft-voting Ensemble), reports
full metrics (accuracy, precision, recall, F1 for the FAKE class), saves the
confusion matrix, derives explainability weights (feature coefficients), and
computes data-driven INSIGHTS used by the Insights / Performance pages.

Run from the project root:
    py backend/train_model.py

Outputs (in backend/):
    pipeline.pkl        - pickled best Pipeline (served by the API)
    model_meta.json     - metrics, confusion matrix, model comparison, insights
"""

import io
import json
import os
import pickle
import urllib.request
import zipfile

import numpy as np
import pandas as pd
from sklearn.ensemble import VotingClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, SGDClassifier
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.naive_bayes import MultinomialNB
from sklearn.neural_network import MLPClassifier
from sklearn.pipeline import Pipeline
from sklearn.svm import LinearSVC
from sklearn.model_selection import train_test_split

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_PATH = os.path.join(BASE_DIR, "pipeline.pkl")
META_PATH = os.path.join(BASE_DIR, "model_meta.json")

DATASET_URL = "https://s3.amazonaws.com/assets.datacamp.com/blog_assets/fake_or_real_news.csv"

SAMPLE_SIZE = 6000


def download_dataset():
    """Download and extract the dataset, returning (text, label) rows."""
    print(f"[1/6] Downloading dataset from {DATASET_URL} ...")
    req = urllib.request.Request(DATASET_URL, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = resp.read()
    print(f"       Download complete ({len(data)/1e6:.1f} MB).")

    rows = []
    df = pd.read_csv(io.BytesIO(data), encoding="utf-8", encoding_errors="ignore")
    # Standard fake_or_real_news.csv format: 'text', 'label' ('REAL'|'FAKE')
    text_col = "text" if "text" in df.columns else df.columns[0]
    label_col = "label" if "label" in df.columns else df.columns[-1]

    for _, row in df.iterrows():
        t = row[text_col]
        lbl = str(row[label_col]).upper().strip()
        if isinstance(t, str) and len(t.strip()) > 20:
            # 1 = FAKE, 0 = REAL
            numeric_label = 1 if lbl in ("FAKE", "1", "TRUE_FAKE") else 0
            rows.append((t.strip(), numeric_label))
    return rows


def build_vectorizer():
    """TF-IDF word (1-2 gram) + char (3-5 gram) feature union."""
    from sklearn.pipeline import FeatureUnion
    word = TfidfVectorizer(
        lowercase=True, strip_accents="unicode", stop_words="english",
        ngram_range=(1, 2), max_features=30000, min_df=2, sublinear_tf=True,
    )
    char = TfidfVectorizer(
        lowercase=True, strip_accents="unicode", analyzer="char_wb",
        ngram_range=(3, 5), max_features=30000, min_df=3, sublinear_tf=True,
    )
    return FeatureUnion([("word", word), ("char", char)], n_jobs=1)


def run_models(X_train, X_test, y_train, y_test, features):
    """Train & evaluate individual models + the ensemble."""
    results = {}

    def evaluate(name, clf):
        pipe = Pipeline([("features", features), ("clf", clf)])
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)
        results[name] = {
            "accuracy": round(accuracy_score(y_test, y_pred), 4),
            "precision_fake": round(precision_score(y_test, y_pred), 4),
            "recall_fake": round(recall_score(y_test, y_pred), 4),
            "f1_fake": round(f1_score(y_test, y_pred), 4),
        }
        print(f"       {name:>18}: acc={results[name]['accuracy']:.3f} "
              f"prec={results[name]['precision_fake']:.3f} "
              f"rec={results[name]['recall_fake']:.3f} "
              f"f1={results[name]['f1_fake']:.3f}")
        return pipe

    print("[3/6] Training individual models ...")
    evaluate("Logistic Regression", LogisticRegression(max_iter=2000, C=1.0, solver="liblinear"))
    evaluate("Linear SVM", LinearSVC(max_iter=4000, C=1.0, random_state=42))
    evaluate("MLP", MLPClassifier(hidden_layer_sizes=(128, 64), max_iter=500, random_state=42))

    print("[4/6] Training soft-voting ensemble ...")
    ensemble = VotingClassifier(
        estimators=[
            ("logreg", LogisticRegression(max_iter=2000, C=1.0, solver="liblinear")),
            ("nb", MultinomialNB(alpha=0.3)),
            ("sgd", SGDClassifier(loss="modified_huber", max_iter=2000, tol=1e-3, random_state=42)),
        ],
        voting="soft",
        n_jobs=1,
    )
    pipe = evaluate("Ensemble (best)", ensemble)
    return results, pipe


def main():
    # 1) Data
    rows = download_dataset()
    if len(rows) < 200:
        raise RuntimeError("Dataset could not be downloaded. Check your internet connection.")
    rows = rows[:SAMPLE_SIZE]
    df = pd.DataFrame(rows, columns=["text", "label"])
    print(f"       Loaded {len(df)} articles ({int((df['label']==1).sum())} fake, "
          f"{int((df['label']==0).sum())} real).")

    # 2) Split
    print("[2/6] Splitting data (80/20 stratified)...")
    X = df["text"]
    y = df["label"]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # 3+4) Models
    features = build_vectorizer()
    results, best_pipe = run_models(X_train, X_test, y_train, y_test, features)

    # 5) Final evaluation of the best (ensemble) pipeline
    print("[5/6] Evaluating ensemble on held-out test set ...")
    y_pred = best_pipe.predict(X_test)
    cm = confusion_matrix(y_test, y_pred).tolist()
    acc = accuracy_score(y_test, y_pred)
    print("\nAccuracy: {:.3f}".format(acc))
    print(classification_report(y_test, y_pred, target_names=["REAL", "FAKE"]))
    print("Confusion matrix (REAL=0, FAKE=1):")
    print(np.array(cm))

    # 6) Explainability weights from the Logistic Regression inside the ensemble
    print("[6/6] Extracting explainability weights + deriving insights ...")
    explainability = extract_explainability(best_pipe)

    # Insights derived from the dataset (real data, not placeholders)
    insights = derive_insights(df)

    # Save model + metadata
    with open(MODEL_PATH, "wb") as f:
        pickle.dump(best_pipe, f)

    meta = {
        "model": "Ensemble (Logistic Regression + MultinomialNB + SGD) - soft voting",
        "features": "TF-IDF word (1-2) + char (3-5) n-grams via FeatureUnion",
        "test_accuracy": round(float(acc), 4),
        "samples": int(len(df)),
        "fake_label": 1,
        "real_label": 0,
        "confusion_matrix": cm,
        "classification_report": classification_report(y_test, y_pred, target_names=["REAL", "FAKE"]),
        "metrics": {
            "accuracy": round(float(acc), 4),
            "precision_fake": round(float(precision_score(y_test, y_pred)), 4),
            "recall_fake": round(float(recall_score(y_test, y_pred)), 4),
            "f1_fake": round(float(f1_score(y_test, y_pred)), 4),
        },
        "model_comparison": results,
        "explainability": explainability,
        "insights": insights,
    }
    with open(META_PATH, "w", encoding="utf-8") as f:
        json.dump(meta, f, indent=2)

    print("\nModel saved to", MODEL_PATH)
    print("Metadata saved to", META_PATH)


def extract_explainability(pipeline):
    """
    Pull the word-level feature coefficients from the Logistic Regression
    inside the ensemble to build a lightweight, LIME-style explainability map.
    """
    try:
        # The ensemble contains a 'logreg' estimator; use its features + coefs.
        logreg = pipeline.named_steps["clf"].named_estimators_["logreg"]
        feature_union = pipeline.named_steps["features"]
        word_vec = feature_union.transformer_list[0][1]  # ('word', TfidfVectorizer)
        coefs = logreg.coef_[0]  # shape (n_features,) — label 1 = FAKE

        vocab = word_vec.vocabulary_
        n_top = 200
        # Coef sign: positive => pushes toward FAKE (label 1)
        fake_terms = sorted(vocab, key=lambda w: coefs[vocab[w]], reverse=True)[:n_top]
        real_terms = sorted(vocab, key=lambda w: coefs[vocab[w]])[:n_top]

        return {
            "fake_indicators": fake_terms,
            "real_indicators": real_terms,
            "note": "Positive coefficients increase FAKE likelihood; negative increase REAL.",
        }
    except Exception as exc:  # pragma: no cover
        print(f"       Could not extract explainability ({exc})")
        return {"fake_indicators": [], "real_indicators": [], "note": str(exc)}


def derive_insights(df):
    """
    Compute real, data-derived insights from the training dataset that feed the
    Insights page. This keeps the analytics data-driven rather than hardcoded.
    """
    fake_df = df[df["label"] == 1]
    real_df = df[df["label"] == 0]

    # 1) Top recurring deceptive keywords in FAKE articles vs REAL
    stop = set("""the a an and or but if then else for of to in on at by with from as is are was were be been being have has had do does did will would can could should may might must not no nor only just very too also over under about between through during before after above below up down out off on over""".split())
    from collections import Counter
    import re

    def top_words(series, k=10):
        c = Counter()
        for t in series:
            for w in re.findall(r"[a-zA-Z]{4,}", t.lower()):
                if w not in stop:
                    c[w] += 1
        return [w for w, _ in c.most_common(k)]

    fake_topics = top_words(fake_df["text"])
    real_topics = top_words(real_df["text"])

    # 2) Article length distribution (fake vs real) — usable for a chart
    fake_lens = fake_df["text"].str.split().str.len()
    real_lens = real_df["text"].str.split().str.len()
    length_bins = ["<100", "100-300", "300-600", "600-1000", ">1000"]
    def length_dist(series):
        return [
            int(((series < 100)).sum()),
            int(((series >= 100) & (series < 300)).sum()),
            int(((series >= 300) & (series < 600)).sum()),
            int(((series >= 600) & (series < 1000)).sum()),
            int((series >= 1000).sum()),
        ]
    length_by_label = {
        "fake": length_dist(fake_lens),
        "real": length_dist(real_lens),
    }

    # 3) Verdict distribution (simple heuristic class balance)
    class_distribution = {
        "fake": int((df["label"] == 1).sum()),
        "real": int((df["label"] == 0).sum()),
    }

    insights = {
        "top_fake_topics": fake_topics,
        "top_real_topics": real_topics,
        "article_length_distribution": {
            "bins": length_bins,
            "values": length_by_label,
        },
        "class_distribution": class_distribution,
        "total_articles": int(len(df)),
        "fake_ratio": round(float((df["label"] == 1).mean()), 4),
    }
    return insights


if __name__ == "__main__":
    main()

