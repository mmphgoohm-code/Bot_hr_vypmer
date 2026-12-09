import atexit
import os
from pathlib import Path
from typing import Any, Dict, Optional

from flask import Flask, jsonify, render_template, request, send_from_directory
from flask_cors import CORS

from config import Config
from database import DatabaseManager
from routes.api import api_bp
from routes.auth import auth_bp
from services.auth_service import bootstrap_admin_from_env, load_user_context
from services.bot_manager import BotManager
from services.migration_service import migrate_legacy_json_directory


def create_app(test_config: Optional[Dict[str, Any]] = None) -> Flask:
    app = Flask(
        __name__,
        template_folder="templates",
        static_folder="static",
        static_url_path="/static",
    )
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    CORS(app, supports_credentials=True)

    db = DatabaseManager(app.config["DATABASE_PATH"])
    app.extensions["db"] = db

    # Optional automatic migration of legacy JSON data/ if configured
    legacy_dir = app.config.get("LEGACY_DATA_DIR")
    if legacy_dir and Path(legacy_dir).is_dir() and not db.list_bots(include_tokens=False):
        try:
            migrate_legacy_json_directory(db, legacy_dir)
        except Exception:
            app.logger.warning("Legacy JSON auto-migration skipped or failed", exc_info=True)

    # Bootstrap admin user only if explicit password was configured via environment
    if app.config.get("DEFAULT_ADMIN_PASSWORD"):
        bootstrap_admin_from_env(
            db,
            username=app.config.get("DEFAULT_ADMIN_USERNAME", "admin"),
            raw_password=app.config.get("DEFAULT_ADMIN_PASSWORD", ""),
        )

    bot_manager = BotManager(
        db=db,
        mode=app.config.get("BOT_EXECUTION_MODE", "threaded"),
        ws_url=app.config.get("HIGHRISE_BOT_WS_URL", "wss://highrise.game/web/botapi"),
        webapi_base=app.config.get("HIGHRISE_WEBAPI_BASE", "https://webapi.highrise.game"),
        gemini_api_key=app.config.get("GEMINI_API_KEY", ""),
    )
    app.extensions["bot_manager"] = bot_manager

    @app.before_request
    def _attach_user():
        load_user_context(db)

    app.register_blueprint(auth_bp)
    app.register_blueprint(api_bp, url_prefix="/api")

    static_assets_dir = Path(app.static_folder) / "assets"

    @app.route("/highrise_bot_clothing_config.json", methods=["GET"])
    @app.route("/highrise_outfits.json", methods=["GET"])
    def serve_root_json_asset():
        filename = request.path.lstrip("/")
        return send_from_directory(static_assets_dir, filename)

    @app.route("/assets/<path:filename>", methods=["GET"])
    def serve_legacy_assets_alias(filename: str):
        if filename.endswith(".css"):
            return send_from_directory(Path(app.static_folder) / "css", filename)
        if filename.endswith(".js"):
            return send_from_directory(Path(app.static_folder) / "js", filename)
        return send_from_directory(static_assets_dir, filename)

    @app.route("/", methods=["GET"])
    def index():
        return render_template("index.html")

    @app.route("/<path:subpath>", methods=["GET"])
    def spa_fallback(subpath: str):
        if subpath.startswith("api/") or subpath.startswith("static/"):
            return jsonify({"success": False, "error": "نقطة النهاية غير موجودة"}), 404
        return render_template("index.html")

    @app.errorhandler(404)
    def handle_404(err):
        if request.path.startswith("/api/"):
            return jsonify({"success": False, "error": "نقطة النهاية غير موجودة"}), 404
        return render_template("index.html"), 200

    @app.errorhandler(500)
    def handle_500(err):
        app.logger.exception("Unhandled server error")
        return jsonify({"success": False, "error": "حدث خطأ داخلي في الخادم"}), 500

    if not app.config.get("TESTING") and app.config.get("BOT_EXECUTION_MODE", "threaded") == "threaded":
        if os.environ.get("AUTO_START_SAVED_BOTS", "true").lower() in ("1", "true", "yes"):
            for bot in db.list_bots(include_tokens=True):
                if bot.get("desiredStatus") == "running" and bot.get("apiToken") and (bot.get("roomId") or bot.get("ownedRoomId")):
                    bot_manager.start_bot(bot["id"])

    atexit.register(bot_manager.shutdown_all)
    return app


if __name__ == "__main__":
    application = create_app()
    port = int(os.getenv("PORT", application.config.get("PORT", 3000)))
    application.run(host="0.0.0.0", port=port, debug=application.config.get("DEBUG", False), threaded=True)
