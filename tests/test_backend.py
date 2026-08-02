"""
TruthLens v2.0 - Automated Test Suite
--------------------------------------
Tests Flask routes, Auth, Analysis, Admin endpoints, and DB persistence.
"""

import json
import pytest
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app import app
from db import init_db, SessionLocal, User, Submission, Feedback


@pytest.fixture
def client(isolated_db):
    app.config["TESTING"] = True
    init_db()
    with app.test_client() as client:
        yield client


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    data = res.get_json()
    assert data["status"] == "ok"


def test_stats_endpoint(client):
    res = client.get("/api/stats")
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert "articles_analyzed" in data


def test_signup_and_login(client):
    # Signup
    signup_res = client.post(
        "/api/auth/signup",
        json={"email": "testuser@example.com", "password": "password123", "full_name": "Test User"},
    )
    assert signup_res.status_code == 201
    signup_data = signup_res.get_json()
    assert signup_data["success"] is True
    assert "access_token" in signup_data

    # Login
    login_res = client.post(
        "/api/auth/login",
        json={"email": "testuser@example.com", "password": "password123"},
    )
    assert login_res.status_code == 200
    login_data = login_res.get_json()
    assert login_data["success"] is True
    token = login_data["access_token"]

    # Me
    me_res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me_res.status_code == 200
    assert me_res.get_json()["user"]["email"] == "testuser@example.com"


def test_detect_endpoint(client):
    # Unauthenticated text detection
    res = client.post(
        "/api/detect",
        json={
            "text": "Scientists at the University of Cambridge published a peer-reviewed study in Nature examining the long-term effects of dietary habits on cardiovascular health.",
            "title": "Cambridge Diet Study",
        },
    )
    assert res.status_code == 200
    data = res.get_json()
    assert data["success"] is True
    assert data["verdict"] in ("REAL", "FAKE", "UNCERTAIN")
    assert "explainability" in data
    assert "fake_words" in data["explainability"]
    assert "real_words" in data["explainability"]

    # Check that explainability fake_words and real_words don't overlap with wrong polarity
    fake_words = set(data["explainability"]["fake_words"])
    real_words = set(data["explainability"]["real_words"])
    assert fake_words.isdisjoint(real_words) or len(fake_words) == 0 or len(real_words) == 0


def test_authenticated_detect_and_history(client):
    # Login as demo user
    login_res = client.post(
        "/api/auth/login",
        json={"email": "demo@truthlens.dev", "password": "demo123"},
    )
    if login_res.status_code != 200:
        client.post(
            "/api/auth/signup",
            json={"email": "demo@truthlens.dev", "password": "demo123", "full_name": "Demo Analyst"},
        )
        login_res = client.post(
            "/api/auth/login",
            json={"email": "demo@truthlens.dev", "password": "demo123"},
        )

    token = login_res.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Detect text with auth token
    detect_res = client.post(
        "/api/detect",
        json={
            "text": "BREAKING: Scientists have CONFIRMED that a secret miracle cure for all diseases exists!",
            "title": "Miracle Cure Fake Story",
        },
        headers=headers,
    )
    assert detect_res.status_code == 200
    sub_id = detect_res.get_json()["submission_id"]
    assert sub_id is not None

    # Fetch submissions
    sub_res = client.get("/api/submissions", headers=headers)
    assert sub_res.status_code == 200
    items = sub_res.get_json()["items"]
    assert any(i["id"] == sub_id for i in items)

    # Fetch detail
    detail_res = client.get(f"/api/submissions/{sub_id}", headers=headers)
    assert detail_res.status_code == 200
    assert detail_res.get_json()["submission"]["title"] == "Miracle Cure Fake Story"
