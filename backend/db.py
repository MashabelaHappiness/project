"""
TruthLens v2.0 - Database layer
-------------------------------
SQLAlchemy models + SQLite engine.

Models:
    User          - application users (role: user | admin)
    Submission    - every article/URL/CSV analyzed (persistent history)
    Feedback      - user-reported corrections on a submission (feedback loop)
"""

import os
from datetime import datetime

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    create_engine,
)
from sqlalchemy.orm import declarative_base, relationship, sessionmaker

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "truthlens.db")
engine = create_engine(f"sqlite:///{DB_PATH}", connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(120), default="")
    role = Column(String(20), default="user")  # "user" | "admin"
    created_at = Column(DateTime, default=datetime.utcnow)

    submissions = relationship("Submission", back_populates="user", cascade="all, delete-orphan")


class Submission(Base):
    __tablename__ = "submissions"

    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    source = Column(String(20), default="text")  # text | url | csv
    title = Column(String(500), default="Untitled")
    content = Column(Text, default="")
    url = Column(String(1000), default="")

    verdict = Column(String(20), nullable=False)        # REAL | FAKE | UNCERTAIN
    fake_probability = Column(Float, default=0.0)
    real_probability = Column(Float, default=0.0)
    confidence = Column(Float, default=0.0)
    credibility = Column(Integer, default=0)
    sentiment_label = Column(String(20), default="NEUTRAL")
    sentiment_confidence = Column(Float, default=0.0)
    clickbait_score = Column(Float, default=0.0)
    clickbait_phrases = Column(Text, default="[]")      # JSON list
    keywords = Column(Text, default="[]")               # JSON list
    explainability = Column(Text, default="{}")         # JSON dict
    word_count = Column(Integer, default=0)

    created_at = Column(DateTime, default=datetime.utcnow, index=True)

    user = relationship("User", back_populates="submissions")
    feedback = relationship("Feedback", back_populates="submission", cascade="all, delete-orphan")


class Feedback(Base):
    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True)
    submission_id = Column(Integer, ForeignKey("submissions.id"), nullable=False, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    is_incorrect = Column(Boolean, default=False)
    correct_verdict = Column(String(20), default="")
    notes = Column(Text, default="")
    created_at = Column(DateTime, default=datetime.utcnow)

    submission = relationship("Submission", back_populates="feedback")


def init_db():
    """Create all tables."""
    Base.metadata.create_all(bind=engine)


def get_db():
    """FastAPI-style dependency / context manager."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_session():
    return SessionLocal()

