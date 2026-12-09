import uuid
from flask import Blueprint, current_app, g, jsonify, render_template, request, session

from services.auth_service import hash_password, require_roles, verify_password

auth_bp = Blueprint("auth", __name__)


def _db():
    return current_app.extensions["db"]


@auth_bp.route("/login", methods=["GET"])
def login_page():
    return render_template("login.html")


@auth_bp.route("/api/auth/me", methods=["GET"])
def auth_me():
    user = getattr(g, "current_user", None)
    return jsonify({
        "authenticated": bool(user),
        "authRequired": bool(current_app.config.get("REQUIRE_DASHBOARD_AUTH", False)),
        "user": user,
    })


@auth_bp.route("/api/auth/register", methods=["POST"])
def auth_register():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username") or "").strip()
    password = str(data.get("password") or "")
    email = str(data.get("email") or "").strip() or None

    if len(username) < 3 or len(username) > 40:
        return jsonify({"success": False, "error": "اسم المستخدم يجب أن يكون بين 3 و 40 حرفاً"}), 400
    if len(password) < 6:
        return jsonify({"success": False, "error": "كلمة المرور يجب أن تكون 6 أحرف على الأقل"}), 400

    db = _db()
    if db.get_user_by_username(username):
        return jsonify({"success": False, "error": "اسم المستخدم مسجل مسبقاً"}), 409

    # Only first user can become admin if no users exist AND env didn't create admin; otherwise strictly 'viewer'
    # Public registration NEVER honors arbitrary role escalation from request body
    assigned_role = "viewer"
    if db.count_users() == 0:
        assigned_role = "admin"

    user = db.create_user(
        user_id=f"usr_{uuid.uuid4().hex[:12]}",
        username=username,
        password_hash=hash_password(password),
        role=assigned_role,
        email=email,
    )
    session["user_id"] = user["id"]
    session["role"] = user["role"]
    return jsonify({
        "success": True,
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user.get("email"),
            "role": user["role"],
        },
    }), 201


@auth_bp.route("/api/auth/login", methods=["POST"])
def auth_login():
    data = request.get_json(silent=True) or {}
    username = str(data.get("username") or "").strip()
    password = str(data.get("password") or "")

    if not username or not password:
        return jsonify({"success": False, "error": "اسم المستخدم وكلمة المرور مطلوبان"}), 400

    db = _db()
    user = db.get_user_by_username(username)
    if not user or not user.get("is_active") or not verify_password(password, user.get("password_hash", "")):
        return jsonify({"success": False, "error": "بيانات الدخول غير صحيحة"}), 401

    db.update_last_login(user["id"])
    session["user_id"] = user["id"]
    session["role"] = user["role"]
    return jsonify({
        "success": True,
        "user": {
            "id": user["id"],
            "username": user["username"],
            "email": user.get("email"),
            "role": user["role"],
        },
    })


@auth_bp.route("/api/auth/logout", methods=["POST"])
def auth_logout():
    session.clear()
    return jsonify({"success": True})


@auth_bp.route("/api/auth/users", methods=["GET"])
@require_roles("admin")
def auth_list_users():
    return jsonify({"success": True, "users": _db().list_users()})
