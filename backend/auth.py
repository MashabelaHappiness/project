"""
TruthLens v2.0 - Authentication layer
-------------------------------------
JWT-based auth (flask-jwt-extended), password hashing (werkzeug), role support.
"""

import re

from flask import Blueprint, jsonify, request
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    get_jwt_identity,
    jwt_required,
)
from werkzeug.security import check_password_hash, generate_password_hash

from db import SessionLocal, User, init_db

auth_bp = Blueprint("auth", __name__)

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def serialize_user(u):
    return {
        "id": u.id,
        "email": u.email,
        "full_name": u.full_name,
        "role": u.role,
        "created_at": u.created_at.isoformat() if u.created_at else None,
    }


@auth_bp.route("/api/auth/signup", methods=["POST"])
def signup():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    full_name = (data.get("full_name") or "").strip()

    if not EMAIL_RE.match(email):
        return jsonify({"success": False, "error": "A valid email address is required."}), 400
    if len(password) < 6:
        return jsonify({"success": False, "error": "Password must be at least 6 characters."}), 400

    db = SessionLocal()
    try:
        if db.query(User).filter_by(email=email).first():
            return jsonify({"success": False, "error": "An account with this email already exists."}), 409

        user = User(
            email=email,
            password_hash=generate_password_hash(password),
            full_name=full_name or email.split("@")[0],
            role="user",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

        return jsonify({
            "success": True,
            "access_token": create_access_token(identity=str(user.id), additional_claims={"role": user.role, "email": user.email}),
            "refresh_token": create_refresh_token(identity=str(user.id)),
            "user": serialize_user(user),
        }), 201
    finally:
        db.close()


@auth_bp.route("/api/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    db = SessionLocal()
    try:
        user = db.query(User).filter_by(email=email).first()
        if not user or not check_password_hash(user.password_hash, password):
            return jsonify({"success": False, "error": "Invalid email or password."}), 401

        return jsonify({
            "success": True,
            "access_token": create_access_token(identity=str(user.id), additional_claims={"role": user.role, "email": user.email}),
            "refresh_token": create_refresh_token(identity=str(user.id)),
            "user": serialize_user(user),
        })
    finally:
        db.close()


@auth_bp.route("/api/auth/reset", methods=["POST"])
def reset():
    """
    Simple password reset: verify email exists + provide a new password.
    In production this would email a reset token; for the capstone demo we
    reset directly with the email + new password.
    """
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    new_password = data.get("new_password") or ""

    if not EMAIL_RE.match(email):
        return jsonify({"success": False, "error": "A valid email address is required."}), 400
    if len(new_password) < 6:
        return jsonify({"success": False, "error": "Password must be at least 6 characters."}), 400

    db = SessionLocal()
    try:
        user = db.query(User).filter_by(email=email).first()
        if not user:
            return jsonify({"success": False, "error": "No account found for that email."}), 404

        user.password_hash = generate_password_hash(new_password)
        db.commit()
        return jsonify({"success": True, "message": "Password reset successfully. You can now sign in."})
    finally:
        db.close()


@auth_bp.route("/api/auth/me", methods=["GET"])
@jwt_required()
def me():
    user_id = int(get_jwt_identity())
    db = SessionLocal()
    try:
        user = db.get(User, user_id)
        if not user:
            return jsonify({"success": False, "error": "User not found."}), 404
        return jsonify({"success": True, "user": serialize_user(user)})
    finally:
        db.close()


@auth_bp.route("/api/auth/refresh", methods=["POST"])
@jwt_required(refresh=True)
def refresh():
    identity = get_jwt_identity()
    db = SessionLocal()
    try:
        user = db.get(User, int(identity))
        role = user.role if user else "user"
        email = user.email if user else ""
        return jsonify({
            "success": True,
            "access_token": create_access_token(identity=str(identity), additional_claims={"role": role, "email": email}),
        })
    finally:
        db.close()

