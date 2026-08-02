"""
Shared pytest fixtures — isolated in-memory DB for every test.
"""

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker


def _patch_session_local(monkeypatch, session_factory):
    """Point every module that imported SessionLocal at the test session."""
    import auth
    import app as app_module
    import db
    import ml

    for module in (db, auth, app_module, ml):
        monkeypatch.setattr(module, "SessionLocal", session_factory)


@pytest.fixture(autouse=True)
def isolated_db(monkeypatch):
    import db

    test_engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
    )
    TestSession = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)
    db.Base.metadata.create_all(bind=test_engine)

    monkeypatch.setattr(db, "engine", test_engine)
    _patch_session_local(monkeypatch, TestSession)

    yield TestSession

    db.Base.metadata.drop_all(bind=test_engine)
