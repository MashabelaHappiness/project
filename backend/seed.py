"""
TruthLens v2.0 - Database seeder
--------------------------------
Creates the admin user and a set of sample submissions (using the real model)
so the History, Insights, Admin and Landing stats are data-driven immediately.

Run:  py backend/seed.py
"""

import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, BASE_DIR)

from werkzeug.security import generate_password_hash  # noqa: E402

from db import SessionLocal, User, init_db  # noqa: E402
from ml import analyze_text, model_loaded  # noqa: E402

SAMPLE_ARTICLES = [
    (
        "text",
        "Scientists at Cambridge University published a peer-reviewed study on diet and heart health.",
        "Scientists confirm healthy diet reduces heart disease risk in large long-term study. The research, published in Nature, tracked more than ten thousand participants over twelve years and found a clear association between balanced nutrition and reduced cardiovascular risk. The authors stressed that the findings are observational rather than causal.",
    ),
    (
        "text",
        "SHOCKING: Miracle cure discovered that big pharma doesn't want you to know about!",
        "BREAKING: Scientists have CONFIRMED that a secret miracle cure for all diseases exists and the government is hiding it! Anonymous experts claim big pharma is suppressing this incredible discovery to protect their profits. You won't believe what they found! Share this before they delete it!",
    ),
    (
        "url",
        "Example News URL",
        "The central bank announced it will keep interest rates unchanged at its latest monetary policy meeting, citing moderate inflation and stable employment figures. Analysts widely expected the decision, released in the committee's official statement on Wednesday.",
    ),
]


def main():
    init_db()
    db = SessionLocal()

    # Admin user
    if not db.query(User).filter_by(email="admin@truthlens.dev").first():
        admin = User(
            email="admin@truthlens.dev",
            password_hash=generate_password_hash("admin123"),
            full_name="System Administrator",
            role="admin",
        )
        db.add(admin)
        db.commit()
        print("[seed] Created admin user: admin@truthlens.dev / admin123")

    demo_user = db.query(User).filter_by(email="demo@truthlens.dev").first()
    if not demo_user:
        demo_user = User(
            email="demo@truthlens.dev",
            password_hash=generate_password_hash("demo123"),
            full_name="Demo Analyst",
            role="user",
        )
        db.add(demo_user)
        db.commit()
        print("[seed] Created demo user: demo@truthlens.dev / demo123")

    model = model_loaded()
    if not model:
        print("[seed] WARNING: model not loaded — sample submissions will use heuristic fallback.")

    # Seed submissions only if the table is empty
    from db import Submission
    if db.query(Submission).count() == 0:
        for source, title, text in SAMPLE_ARTICLES:
            analyze_text(
                text,
                title=title,
                source=source,
                url="https://example.com/news/article" if source == "url" else "",
                user_id=demo_user.id,
                persist=True,
            )
            print(f"[seed] Seeded submission: {title[:40]}...")
    else:
        print("[seed] Submissions already exist — skipping sample seeding.")

    db.close()
    print("[seed] Done.")


if __name__ == "__main__":
    main()

