import os
import secrets
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Config:
    BASE_DIR = BASE_DIR
    FLASK_ENV = os.getenv("FLASK_ENV", "production").strip().lower()
    DEBUG = os.getenv("FLASK_DEBUG", "0").strip() in ("1", "true", "yes")
    PORT = int(os.getenv("PORT", "3000"))

    # Never rely on a weak static fallback secret in runtime
    _env_secret = os.getenv("SECRET_KEY", "").strip()
    SECRET_KEY = _env_secret if _env_secret else secrets.token_hex(32)

    _db_env = os.getenv("DATABASE_PATH", "database/bot_system.db").strip()
    _db_path = Path(_db_env)
    DATABASE_PATH = str(_db_path if _db_path.is_absolute() else (BASE_DIR / _db_path))

    REQUIRE_DASHBOARD_AUTH = os.getenv("REQUIRE_DASHBOARD_AUTH", "false").strip().lower() in ("1", "true", "yes")
    DEFAULT_ADMIN_USERNAME = os.getenv("DEFAULT_ADMIN_USERNAME", "admin").strip() or "admin"
    DEFAULT_ADMIN_PASSWORD = os.getenv("DEFAULT_ADMIN_PASSWORD", "").strip()

    # "threaded" for standalone/local/Always-on server; "wsgi" on PythonAnywhere WSGI web app
    BOT_EXECUTION_MODE = os.getenv("BOT_EXECUTION_MODE", "threaded").strip().lower()

    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
    HIGHRISE_WEBAPI_BASE = os.getenv("HIGHRISE_WEBAPI_BASE", "https://webapi.highrise.game").strip().rstrip("/")
    HIGHRISE_BOT_WS_URL = os.getenv("HIGHRISE_BOT_WS_URL", "wss://highrise.game/web/botapi").strip()
    LEGACY_DATA_DIR = os.getenv("LEGACY_DATA_DIR", "").strip()

    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    JSON_AS_ASCII = False
