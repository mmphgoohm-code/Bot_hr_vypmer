import functools
import uuid
from typing import Callable, Optional

from flask import current_app, g, jsonify, request, session
from werkzeug.security import check_password_hash, generate_password_hash


def hash_password(raw_password: str) -> str:
    return generate_password_hash(raw_password, method="pbkdf2:sha256", salt_length=16)


def verify_password(raw_password: str, password_hash: str) -> bool:
    if not raw_password or not password_hash:
        return False
    return check_password_hash(password_hash, raw_password)


def bootstrap_admin_from_env(db, username: str, raw_password: str) -> None:
    if not raw_password or len(raw_password.strip()) < 6:
        return
    if db.get_user_by_username(username):
        return
    db.create_user(
        user_id=f"usr_{uuid.uuid4().hex[:12]}",
        username=username,
        password_hash=hash_password(raw_password),
        role="admin",
    )


def get_current_user(db) -> Optional[dict]:
    uid = session.get("user_id")
    if not uid:
        return None
    user = db.get_user_by_id(uid)
    if not user or not user.get("is_active"):
        session.clear()
        return None
    return {
        "id": user["id"],
        "username": user["username"],
        "email": user.get("email"),
        "role": user["role"],
        "createdAt": user["created_at"],
    }


def load_user_context(db):
    g.current_user = get_current_user(db)


def require_auth_if_enabled(fn: Callable) -> Callable:
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        if not current_app.config.get("REQUIRE_DASHBOARD_AUTH", False):
            return fn(*args, **kwargs)
        if not getattr(g, "current_user", None):
            return jsonify({"success": False, "error": "المصادقة مطلوبة للوصول إلى هذا المورد"}), 401
        return fn(*args, **kwargs)

    return wrapper


def require_roles(*allowed_roles: str) -> Callable:
    def decorator(fn: Callable) -> Callable:
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            user = getattr(g, "current_user", None)
            if not user:
                if not current_app.config.get("REQUIRE_DASHBOARD_AUTH", False):
                    return jsonify({"success": False, "error": "يجب تسجيل الدخول لتنفيذ هذه العملية الإدارية"}), 401
                return jsonify({"success": False, "error": "المصادقة مطلوبة"}), 401
            if allowed_roles and user.get("role") not in allowed_roles:
                return jsonify({"success": False, "error": "ليس لديك صلاحية كافية لهذا الإجراء"}), 403
            return fn(*args, **kwargs)

        return wrapper

    return decorator
