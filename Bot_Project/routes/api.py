import copy
import json
import os
import queue
import re
import time
from typing import Any, Dict

from flask import Blueprint, Response, current_app, g, jsonify, request, stream_with_context

from services.ai_service import generate_chat_reply, stream_chat_reply
from services.auth_service import require_auth_if_enabled
from services.bot_worker import generate_standalone_python_runner
from services.highrise_api import parse_highrise_room_url, probe_highrise_details
from services.migration_service import migrate_legacy_json_directory

api_bp = Blueprint("api", __name__)
SERVER_START_TIME = time.time()


def _db():
    return current_app.extensions["db"]


def _bm():
    return current_app.extensions["bot_manager"]


def _now_ms() -> int:
    return int(time.time() * 1000)


# ================= HEALTH & KEEP-ALIVE =================


@api_bp.route("/ping", methods=["GET"])
@api_bp.route("/keepalive", methods=["GET"])
@api_bp.route("/health", methods=["GET"])
def handle_keepalive_ping():
    db = _db()
    bm = _bm()
    bots = db.list_bots(include_tokens=False)
    active_bots = [b for b in bots if b.get("desiredStatus") != "stopped"]
    running_details = [
        {
            "id": b["id"],
            "name": b["name"],
            "botRealName": b.get("botRealName") or b["name"],
            "roomName": b.get("roomName") or "غرفة Highrise",
            "hasProcess": bm.is_running(b["id"]),
            "status": "running" if bm.is_running(b["id"]) else "reconnecting",
        }
        for b in active_bots
    ]
    resp = jsonify({
        "status": "online",
        "message": "Highrise 24/7 Multi-Bot Continuous Host Engine (Flask + SQLite) is ACTIVE",
        "timestamp": _now_ms(),
        "uptimeSeconds": int(time.time() - SERVER_START_TIME),
        "activeBotsCount": len(active_bots),
        "activeProcesses": bm.get_active_processes_count(),
        "executionMode": current_app.config.get("BOT_EXECUTION_MODE", "threaded"),
        "bots": running_details,
    })
    resp.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    return resp


# ================= BOTS CRUD & PROBE =================


@api_bp.route("/bots", methods=["GET"])
@require_auth_if_enabled
def get_bots():
    db = _db()
    bm = _bm()
    bots = db.list_bots(include_tokens=True)
    result = []
    for b in bots:
        if b.get("desiredStatus") == "stopped":
            result.append({**b, "status": "stopped", "desiredStatus": "stopped"})
        else:
            is_active = bm.is_running(b["id"])
            status = "running" if is_active else ("stopped" if b.get("status") == "running" else b.get("status"))
            result.append({**b, "status": status})
    return jsonify(result)


@api_bp.route("/bots", methods=["POST"])
@require_auth_if_enabled
def create_bot():
    data = request.get_json(silent=True) or {}
    name = str(data.get("name") or "").strip()
    api_token = str(data.get("apiToken") or "").strip()
    room_url = str(data.get("roomUrl") or "").strip()
    bot_real_name = str(data.get("botRealName") or "").strip()
    auto_start = bool(data.get("autoStart"))

    if not name or not api_token or not room_url:
        return jsonify({"error": "اسم البوت والتوقيع والرابط معلومات مطلوبة"}), 400

    parsed = parse_highrise_room_url(room_url)
    target_room_id = parsed["ownedRoomId"] or parsed["roomId"]

    detected_real_name = bot_real_name
    detected_room_name = ""
    detected_user_id = ""
    detected_owner_id = ""

    if not data.get("skipProbe"):
        try:
            probed = probe_highrise_details(
                api_token,
                target_room_id,
                webapi_base=current_app.config["HIGHRISE_WEBAPI_BASE"],
                ws_url=current_app.config["HIGHRISE_BOT_WS_URL"],
            )
            if probed.get("success"):
                detected_real_name = probed.get("botUsername") or detected_real_name
                detected_room_name = probed.get("roomName") or ""
                detected_user_id = probed.get("botUserId") or ""
                detected_owner_id = probed.get("roomOwnerId") or ""
        except Exception:
            pass

    bot_id = f"bot_{os.urandom(4).hex()}"
    owner_uid = getattr(g, "current_user", None)["id"] if getattr(g, "current_user", None) else None
    new_bot = _db().create_bot(
        {
            "id": bot_id,
            "name": name or detected_real_name or "بوت Highrise",
            "botRealName": detected_real_name or name,
            "roomName": detected_room_name,
            "botUserId": detected_user_id,
            "roomOwnerId": detected_owner_id,
            "apiToken": api_token,
            "roomId": target_room_id,
            "ownedRoomId": parsed["ownedRoomId"],
            "inviteId": parsed["inviteId"],
            "status": "stopped",
            "desiredStatus": "running" if auto_start else "stopped",
            "createdAt": _now_ms(),
            "isCustomCode": False,
            "customCode": "",
            "isDemo": False,
        },
        owner_user_id=owner_uid,
    )

    if auto_start:
        _bm().start_bot(bot_id)
        new_bot = _db().get_bot(bot_id) or new_bot

    return jsonify(new_bot)


@api_bp.route("/bots/probe", methods=["POST"])
@require_auth_if_enabled
def probe_bot():
    data = request.get_json(silent=True) or {}
    api_token = str(data.get("apiToken") or "").strip()
    room_url = str(data.get("roomUrl") or "").strip()
    if not api_token:
        return jsonify({"success": False, "error": "رمز التوكن مطلوب"}), 400

    parsed = parse_highrise_room_url(room_url)
    target_room_id = parsed["ownedRoomId"] or parsed["roomId"]
    try:
        probed = probe_highrise_details(
            api_token,
            target_room_id,
            webapi_base=current_app.config["HIGHRISE_WEBAPI_BASE"],
            ws_url=current_app.config["HIGHRISE_BOT_WS_URL"],
        )
        return jsonify(probed)
    except Exception as exc:
        current_app.logger.exception("Probe failed")
        return jsonify({"success": False, "error": f"فشل التحقق من الاتصال: {exc}"})


@api_bp.route("/bots/sync-backup", methods=["POST"])
@require_auth_if_enabled
def sync_backup_from_client():
    data = request.get_json(silent=True) or {}
    client_bots = data.get("bots")
    client_configs = data.get("configs") if isinstance(data.get("configs"), dict) else {}
    if not isinstance(client_bots, list):
        return jsonify({"error": "Invalid backup payload"}), 400

    db = _db()
    for cb in client_bots:
        if not isinstance(cb, dict) or not cb.get("id"):
            continue
        bid = str(cb["id"])
        if db.is_bot_deleted(bid):
            continue
        if not db.get_bot(bid):
            db.create_bot(cb)
            if bid in client_configs and isinstance(client_configs[bid], dict):
                db.save_bot_config(bid, copy.deepcopy(client_configs[bid]))

    bots = db.list_bots()
    return jsonify({"success": True, "count": len(bots), "bots": bots})


@api_bp.route("/bots/<bot_id>", methods=["PUT"])
@require_auth_if_enabled
def update_bot(bot_id: str):
    db = _db()
    existing = db.get_bot(bot_id)
    if not existing:
        return jsonify({"error": "البوت غير موجود"}), 404

    data = request.get_json(silent=True) or {}
    updates: Dict[str, Any] = {}
    if data.get("roomUrl"):
        parsed = parse_highrise_room_url(str(data["roomUrl"]))
        updates["roomId"] = parsed["ownedRoomId"] or parsed["roomId"]
        updates["ownedRoomId"] = parsed["ownedRoomId"]
        updates["inviteId"] = parsed["inviteId"]

    for key in ("name", "botRealName", "apiToken", "isCustomCode", "customCode"):
        if key in data and data[key] is not None:
            updates[key] = data[key]

    if (data.get("apiToken") or data.get("roomUrl")) and not data.get("skipProbe"):
        try:
            tok = updates.get("apiToken") or existing["apiToken"]
            rid = updates.get("roomId") or existing["roomId"]
            probed = probe_highrise_details(
                tok,
                rid,
                webapi_base=current_app.config["HIGHRISE_WEBAPI_BASE"],
                ws_url=current_app.config["HIGHRISE_BOT_WS_URL"],
                skip_ws=_bm().is_running(bot_id),
            )
            if probed.get("success"):
                if probed.get("botUsername"):
                    updates["botRealName"] = probed["botUsername"]
                if probed.get("roomName"):
                    updates["roomName"] = probed["roomName"]
                if probed.get("botUserId"):
                    updates["botUserId"] = probed["botUserId"]
                if probed.get("roomOwnerId"):
                    updates["roomOwnerId"] = probed["roomOwnerId"]
        except Exception:
            pass

    updated = db.update_bot(bot_id, updates)
    _bm().broadcast_sse(bot_id, "bot_updated", updated)
    return jsonify(updated)


@api_bp.route("/bots/<bot_id>", methods=["DELETE"])
@require_auth_if_enabled
def delete_bot(bot_id: str):
    bm = _bm()
    bm.stop_bot(bot_id)
    bm.broadcast_sse(bot_id, "bot_deleted", {"id": bot_id, "deleted": True})
    deleted = _db().delete_bot_permanently(bot_id)
    if not deleted:
        return jsonify({"success": True, "permanent": True, "message": "البوت محذوف بالفعل."})
    return jsonify({
        "success": True,
        "permanent": True,
        "message": "تم حذف البوت وجميع بياناته وإعداداته وسجلاته نهائياً وإلى الأبد دون ترك أي أثر في السيرفر أو النظام.",
    })


# ================= LIFECYCLE & RUNNER EXPORT =================


@api_bp.route("/bots/<bot_id>/start", methods=["POST"])
@require_auth_if_enabled
def start_bot(bot_id: str):
    if _bm().start_bot(bot_id):
        return jsonify({"success": True, "status": "running"})
    return jsonify({"error": "فشل تشغيل البوت"}), 500


@api_bp.route("/bots/<bot_id>/stop", methods=["POST"])
@require_auth_if_enabled
def stop_bot(bot_id: str):
    _bm().stop_bot(bot_id)
    return jsonify({"success": True, "status": "stopped"})


@api_bp.route("/bots/<bot_id>/restart", methods=["POST"])
@require_auth_if_enabled
def restart_bot(bot_id: str):
    if _bm().restart_bot(bot_id):
        return jsonify({"success": True, "status": "running"})
    return jsonify({"error": "فشل إعادة تشغيل البوت"}), 500


@api_bp.route("/bots/start-all", methods=["POST"])
@require_auth_if_enabled
def start_all_bots():
    bots = _db().list_bots()
    bm = _bm()
    started = 0
    for b in bots:
        if b.get("apiToken") and (b.get("roomId") or b.get("ownedRoomId")):
            if bm.start_bot(b["id"]):
                started += 1
    return jsonify({"success": True, "startedCount": started, "totalBots": len(bots)})


@api_bp.route("/bots/stop-all", methods=["POST"])
@require_auth_if_enabled
def stop_all_bots():
    bots = _db().list_bots()
    bm = _bm()
    for b in bots:
        bm.stop_bot(b["id"])
    return jsonify({
        "success": True,
        "stoppedCount": len(bots),
        "message": "تم إيقاف جميع البوتات وخروجها من الغرف بنجاح",
    })


@api_bp.route("/bots/restart-all", methods=["POST"])
@require_auth_if_enabled
def restart_all_bots():
    bots = _db().list_bots()
    bm = _bm()
    restarted = 0
    for b in bots:
        if b.get("apiToken") and (b.get("roomId") or b.get("ownedRoomId")):
            if bm.restart_bot(b["id"]):
                restarted += 1
    return jsonify({"success": True, "restartedCount": restarted, "totalBots": len(bots)})


@api_bp.route("/bots/<bot_id>/force-heal", methods=["POST"])
@require_auth_if_enabled
def force_heal_bot(bot_id: str):
    bm = _bm()
    was_running = bm.is_running(bot_id)
    bm.restart_bot(bot_id)
    msg = "تم إعادة تنشيط الاتصال المباشر للبوت وتطهير القناة" if was_running else "تم إعادة إطلاق عملية البوت بنجاح"
    return jsonify({"success": True, "message": msg})


@api_bp.route("/bots/<bot_id>/test-connection", methods=["POST"])
@require_auth_if_enabled
def test_bot_connection(bot_id: str):
    db = _db()
    bm = _bm()
    bot = db.get_bot(bot_id)
    if not bot:
        return jsonify({"success": False, "message": "البوت غير موجود في النظام"}), 404

    token = (bot.get("apiToken") or "").strip()
    if len(token) < 8:
        return jsonify({"success": False, "code": "INVALID_TOKEN", "message": "رمز Highrise API Token غير موجود أو قصير جداً."})

    parsed = parse_highrise_room_url(bot.get("ownedRoomId") or bot.get("roomId") or "")
    clean_room = parsed["ownedRoomId"] or parsed["roomId"]
    is_running = bm.is_running(bot_id)

    try:
        probed = probe_highrise_details(
            token,
            clean_room,
            webapi_base=current_app.config["HIGHRISE_WEBAPI_BASE"],
            ws_url=current_app.config["HIGHRISE_BOT_WS_URL"],
            skip_ws=is_running,
        )
    except Exception as exc:
        return jsonify({"success": False, "message": f"⚠️ تعذر الوصول لسيرفرات Highrise للتحقق من التوكن: {exc}"})

    if not probed.get("success"):
        return jsonify({
            "success": False,
            "code": "INVALID_CREDENTIALS",
            "message": probed.get("error") or "رمز API Token غير صالح أو تم إلغاؤه من Highrise.",
        })

    updates = {}
    if probed.get("botUsername") and probed["botUsername"] != bot.get("botRealName"):
        updates["botRealName"] = probed["botUsername"]
    if probed.get("roomName") and probed["roomName"] != bot.get("roomName"):
        updates["roomName"] = probed["roomName"]
    if probed.get("botUserId") and probed["botUserId"] != bot.get("botUserId"):
        updates["botUserId"] = probed["botUserId"]
    if updates:
        bot = db.update_bot(bot_id, updates) or bot
        bm.broadcast_sse(bot_id, "bot_updated", bot)

    display_room = bot.get("roomName") or "معرف الغرفة صالح"
    display_bot = bot.get("botRealName") or bot.get("name")

    if is_running:
        metrics = db.get_bot_metrics(bot_id, is_running=True)
        return jsonify({
            "success": True,
            "code": "ACTIVE_RUNNING",
            "botStatus": "running",
            "roomName": display_room,
            "botRealName": display_bot,
            "botUserId": bot.get("botUserId") or None,
            "pingMs": metrics.get("pingMs", 28),
            "commandsProcessed": metrics.get("commandsProcessed", 0),
            "message": f'🟢 البوت متصل وشغال 24/7 داخل اللعبة (معلومات حقيقية):\n🏠 الغرفة: "{display_room}"\n🤖 اسم البوت في اللعبة: @{display_bot}',
        })

    return jsonify({
        "success": True,
        "code": "VALID_CREDENTIALS",
        "botStatus": "stopped",
        "roomName": display_room,
        "botRealName": display_bot,
        "botUserId": bot.get("botUserId") or None,
        "pingMs": probed.get("pingMs", 25),
        "message": f'✅ تم التحقق بنجاح! رمز API Token صالح ومعتمد لدى Highrise (الغرفة: "{display_room}"). البوت متوقف حالياً وسيدخل الغرفة فور الضغط على زر تشغيل ▶️.',
    })


@api_bp.route("/bots/<bot_id>/export-runner", methods=["GET"])
@require_auth_if_enabled
def export_bot_runner(bot_id: str):
    db = _db()
    bot = db.get_bot(bot_id)
    if not bot:
        return jsonify({"error": "البوت غير موجود"}), 404
    script = generate_standalone_python_runner(
        bot=bot,
        config=db.get_bot_config(bot_id),
        custom_outfits=db.get_custom_outfits(),
        custom_emotes=db.get_custom_emotes(),
    )
    return Response(
        script,
        mimetype="text/x-python",
        headers={"Content-Disposition": f'attachment; filename="highrise_bot_{bot_id}_runner.py"'},
    )


# ================= CONFIG, METRICS, LOGS, STREAM =================


@api_bp.route("/bots/<bot_id>/config", methods=["GET"])
@require_auth_if_enabled
def get_bot_config(bot_id: str):
    return jsonify(_db().get_bot_config(bot_id))


@api_bp.route("/bots/<bot_id>/config", methods=["PUT"])
@require_auth_if_enabled
def put_bot_config(bot_id: str):
    data = request.get_json(silent=True) or {}
    saved = _db().save_bot_config(bot_id, data)
    _bm().broadcast_sse(bot_id, "config_updated", saved)
    return jsonify(saved)


@api_bp.route("/bots/<bot_id>/metrics", methods=["GET"])
@require_auth_if_enabled
def get_bot_metrics(bot_id: str):
    return jsonify(_db().get_bot_metrics(bot_id, is_running=_bm().is_running(bot_id)))


@api_bp.route("/bots/<bot_id>/logs", methods=["GET"])
@require_auth_if_enabled
def get_bot_logs(bot_id: str):
    return jsonify(_db().get_bot_logs(bot_id))


@api_bp.route("/bots/<bot_id>/stream", methods=["GET"])
@require_auth_if_enabled
def stream_bot_events(bot_id: str):
    db = _db()
    bm = _bm()
    mode = current_app.config.get("BOT_EXECUTION_MODE", "threaded")
    single_shot = request.args.get("once") == "1"

    def event_stream():
        q = bm.subscribe_sse(bot_id)
        try:
            yield f"event: init_logs\ndata: {json.dumps(db.get_bot_logs(bot_id), ensure_ascii=False)}\n\n"
            yield f"event: players\ndata: {json.dumps(db.get_room_players(bot_id), ensure_ascii=False)}\n\n"
            yield f"event: metrics\ndata: {json.dumps(db.get_bot_metrics(bot_id, bm.is_running(bot_id)), ensure_ascii=False)}\n\n"
            yield f"event: custom_outfits_updated\ndata: {json.dumps(db.get_custom_outfits(), ensure_ascii=False)}\n\n"
            yield f"event: custom_emotes_updated\ndata: {json.dumps(db.get_custom_emotes(), ensure_ascii=False)}\n\n"
            yield f"event: custom_commands_updated\ndata: {json.dumps(db.get_custom_commands(), ensure_ascii=False)}\n\n"
            yield f"event: init_dms\ndata: {json.dumps(db.get_formatted_conversations(bot_id), ensure_ascii=False)}\n\n"

            if single_shot:
                return

            # Bounded duration in WSGI mode so worker threads never exhaust PythonAnywhere workers
            max_seconds = 25 if mode == "wsgi" else 300
            deadline = time.time() + max_seconds
            while time.time() < deadline:
                try:
                    msg = q.get(timeout=5.0)
                    yield msg
                except queue.Empty:
                    yield ": keep-alive\n\n"
        finally:
            bm.unsubscribe_sse(bot_id, q)

    return Response(
        stream_with_context(event_stream()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive", "X-Accel-Buffering": "no"},
    )


@api_bp.route("/bots/<bot_id>/action", methods=["POST"])
@require_auth_if_enabled
def execute_bot_action(bot_id: str):
    data = request.get_json(silent=True) or {}
    command = data.get("command")
    payload = data.get("payload")
    if not command:
        return jsonify({"error": "الأمر مطلوب"}), 400
    if not _bm().send_command(bot_id, str(command), payload):
        return jsonify({"error": "البوت متوقف، يجب تشغيله أولاً لإرسال الأوامر"}), 400
    return jsonify({"success": True})


# ================= DMs SYSTEM =================


@api_bp.route("/bots/<bot_id>/dms", methods=["GET"])
@require_auth_if_enabled
def get_bot_dms(bot_id: str):
    return jsonify({"success": True, "conversations": _db().get_formatted_conversations(bot_id)})


@api_bp.route("/bots/<bot_id>/dms/send", methods=["POST"])
@require_auth_if_enabled
def send_bot_dm(bot_id: str):
    data = request.get_json(silent=True) or {}
    message = str(data.get("message") or "").strip()
    user_id = str(data.get("userId") or "").strip() or None
    username = str(data.get("username") or "").strip().lstrip("@") or None
    conversation_id = data.get("conversationId") or None
    send_type = str(data.get("type") or "inbox")

    if not message:
        return jsonify({"error": "محتوى الرسالة مطلوب ولا يمكن أن يكون فارغاً"}), 400
    if not user_id and not username and not conversation_id:
        return jsonify({"error": "يجب تحديد المستخدم المستهدف (اسم المستخدم أو معرّف اللاعب)"}), 400

    bm = _bm()
    if not bm.is_running(bot_id):
        return jsonify({"error": "البوت متوقف حالياً. يرجى تشغيل البوت لتتمكن من إرسال الرسالة بالخاص."}), 400

    bm.send_command(
        bot_id,
        "send_dm",
        {
            "userId": user_id,
            "username": username,
            "conversationId": conversation_id,
            "message": message,
            "type": send_type,
        },
    )

    saved_msg = _db().add_bot_dm(
        bot_id,
        {
            "userId": user_id or "unknown",
            "username": username or "لاعب",
            "conversationId": conversation_id,
            "text": message,
            "direction": "out",
            "type": send_type,
            "timestamp": _now_ms(),
            "status": "sent",
        },
    )
    convs = _db().get_formatted_conversations(bot_id)
    bm.broadcast_sse(bot_id, "private_message", saved_msg)
    bm.broadcast_sse(bot_id, "dms_updated", convs)
    return jsonify({"success": True, "message": saved_msg, "conversations": convs})


@api_bp.route("/bots/<bot_id>/dms/<user_id>", methods=["DELETE"])
@require_auth_if_enabled
def delete_bot_dm_user(bot_id: str, user_id: str):
    convs = _db().delete_bot_dm_user(bot_id, user_id)
    _bm().broadcast_sse(bot_id, "dms_updated", convs)
    return jsonify({"success": True, "conversations": convs})


@api_bp.route("/bots/<bot_id>/dms/clear", methods=["POST"])
@require_auth_if_enabled
def clear_bot_dms(bot_id: str):
    _db().clear_bot_dms(bot_id)
    _bm().broadcast_sse(bot_id, "dms_updated", [])
    return jsonify({"success": True, "conversations": []})


# ================= COMMANDS, EMOTES, OUTFITS, TELEPORT, ALIASES =================


@api_bp.route("/commands", methods=["GET"])
@require_auth_if_enabled
def get_commands():
    return jsonify(_db().get_custom_commands())


@api_bp.route("/commands", methods=["POST"])
@require_auth_if_enabled
def save_command():
    data = request.get_json(silent=True) or {}
    cmds = _db().save_custom_command(data)
    _bm().broadcast_sse("__all__", "custom_commands_updated", cmds)
    return jsonify({"success": True, "commands": cmds})


@api_bp.route("/commands", methods=["PUT"])
@require_auth_if_enabled
def replace_commands():
    data = request.get_json(silent=True) or {}
    commands = data.get("commands")
    if not isinstance(commands, list):
        return jsonify({"error": "قائمة الأوامر يجب أن تكون مصفوفة"}), 400
    cmds = _db().save_all_custom_commands(commands)
    _bm().broadcast_sse("__all__", "custom_commands_updated", cmds)
    return jsonify({"success": True, "commands": cmds})


@api_bp.route("/commands/reset", methods=["POST"])
@require_auth_if_enabled
def reset_commands():
    cmds = _db().reset_custom_commands()
    _bm().broadcast_sse("__all__", "custom_commands_updated", cmds)
    return jsonify({"success": True, "commands": cmds})


@api_bp.route("/commands/<cmd_id>", methods=["DELETE"])
@require_auth_if_enabled
def delete_command(cmd_id: str):
    cmds = _db().delete_custom_command(cmd_id)
    _bm().broadcast_sse("__all__", "custom_commands_updated", cmds)
    return jsonify({"success": True, "commands": cmds})


@api_bp.route("/custom-emotes", methods=["GET"])
@require_auth_if_enabled
def get_custom_emotes():
    return jsonify(_db().get_custom_emotes())


@api_bp.route("/custom-emotes", methods=["POST"])
@require_auth_if_enabled
def save_custom_emote():
    data = request.get_json(silent=True) or {}
    try:
        emotes = _db().save_custom_emote(data)
        _bm().broadcast_sse("__all__", "custom_emotes_updated", emotes)
        return jsonify({"success": True, "customEmotes": emotes})
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400


@api_bp.route("/custom-emotes/sync", methods=["POST"])
@require_auth_if_enabled
def sync_custom_emotes():
    data = request.get_json(silent=True) or {}
    db = _db()
    raw_list = data.get("customEmotes") if isinstance(data.get("customEmotes"), list) else db.get_custom_emotes()
    emotes = db.sync_custom_emotes(raw_list)
    _bm().broadcast_sse("__all__", "custom_emotes_updated", emotes)
    return jsonify({"success": True, "customEmotes": emotes})


@api_bp.route("/custom-emotes/<int:emote_id>", methods=["DELETE"])
@require_auth_if_enabled
def delete_custom_emote(emote_id: int):
    emotes = _db().delete_custom_emote(emote_id)
    _bm().broadcast_sse("__all__", "custom_emotes_updated", emotes)
    return jsonify({"success": True, "customEmotes": emotes})


@api_bp.route("/custom-outfits", methods=["GET"])
@require_auth_if_enabled
def get_custom_outfits():
    return jsonify(_db().get_custom_outfits())


@api_bp.route("/custom-outfits", methods=["POST"])
@require_auth_if_enabled
def save_custom_outfit():
    data = request.get_json(silent=True) or {}
    if not data.get("name") or not isinstance(data.get("itemIds"), list):
        return jsonify({"error": "اسم الطقم والقطع معلومات مطلوبة"}), 400
    saved = _db().save_custom_outfit(data)
    _bm().broadcast_sse("__all__", "custom_outfits_updated", _db().get_custom_outfits())
    return jsonify(saved)


@api_bp.route("/custom-outfits/<outfit_id>", methods=["DELETE"])
@require_auth_if_enabled
def delete_custom_outfit(outfit_id: str):
    _db().delete_custom_outfit(outfit_id)
    _bm().broadcast_sse("__all__", "custom_outfits_updated", _db().get_custom_outfits())
    return jsonify({"success": True})


@api_bp.route("/bots/<bot_id>/teleport-points/<key>", methods=["DELETE"])
@require_auth_if_enabled
def delete_bot_teleport_point(bot_id: str, key: str):
    db = _db()
    cfg = db.get_bot_config(bot_id)
    tp = cfg.get("teleportPoints") if isinstance(cfg.get("teleportPoints"), dict) else {}
    tp.pop(key, None)
    cfg["teleportPoints"] = tp
    db.save_teleport_points({}, room_id=cfg.get("roomId"), delete_key=key)
    db.save_bot_config(bot_id, cfg)
    _bm().broadcast_sse(bot_id, "config_updated", cfg)
    return jsonify({"success": True, "teleportPoints": cfg.get("teleportPoints", {})})


@api_bp.route("/teleport-points/<key>", methods=["DELETE"])
@require_auth_if_enabled
def delete_global_teleport_point(key: str):
    _db().delete_teleport_point(key)
    return jsonify({"success": True})


@api_bp.route("/bots/<bot_id>/aliases", methods=["GET"])
@require_auth_if_enabled
def get_bot_aliases(bot_id: str):
    db = _db()
    cfg = db.get_bot_config(bot_id)
    bot = db.get_bot(bot_id)
    room_id = cfg.get("roomId") or (bot.get("roomId") if bot else None)
    return jsonify({"success": True, "aliases": db.get_user_aliases(room_id)})


@api_bp.route("/bots/<bot_id>/aliases", methods=["POST"])
@require_auth_if_enabled
def save_bot_alias(bot_id: str):
    data = request.get_json(silent=True) or {}
    username = str(data.get("username") or "").strip()
    alias = str(data.get("alias") or "").strip()
    if not username or not alias:
        return jsonify({"error": "يرجى تقديم اسم المستخدم والاسم المختصر"}), 400

    db = _db()
    clean_user = re.sub(r"[@()\[\]]", "", username).strip()
    clean_key = clean_user.lower()
    cfg = db.get_bot_config(bot_id)
    bot = db.get_bot(bot_id)
    room_id = cfg.get("roomId") or (bot.get("roomId") if bot else None)

    aliases = cfg.get("userAliases") if isinstance(cfg.get("userAliases"), dict) else {}
    aliases[clean_key] = {
        "username": clean_user,
        "alias": alias,
        "setBy": data.get("setBy") or "لوحة التحكم",
        "updatedAt": _now_ms(),
    }
    cfg["userAliases"] = aliases
    db.save_user_aliases(aliases, room_id=room_id)
    db.save_bot_config(bot_id, cfg)
    _bm().broadcast_sse(bot_id, "config_updated", cfg)
    return jsonify({"success": True, "aliases": cfg["userAliases"]})


@api_bp.route("/bots/<bot_id>/aliases/<username>", methods=["DELETE"])
@require_auth_if_enabled
def delete_bot_alias(bot_id: str, username: str):
    db = _db()
    clean_key = re.sub(r"[@()\[\]]", "", username).strip().lower()
    cfg = db.get_bot_config(bot_id)
    bot = db.get_bot(bot_id)
    room_id = cfg.get("roomId") or (bot.get("roomId") if bot else None)
    aliases = cfg.get("userAliases") if isinstance(cfg.get("userAliases"), dict) else {}
    aliases.pop(clean_key, None)
    cfg["userAliases"] = aliases
    db.delete_user_alias(clean_key, room_id=room_id)
    db.save_bot_config(bot_id, cfg)
    _bm().broadcast_sse(bot_id, "config_updated", cfg)
    return jsonify({"success": True, "aliases": aliases})


# ================= BACKUP & LEGACY JSON MIGRATION =================


@api_bp.route("/backup/export", methods=["GET"])
@require_auth_if_enabled
def export_backup():
    backup = _db().export_backup()
    return Response(
        json.dumps(backup, ensure_ascii=False, indent=2),
        mimetype="application/json",
        headers={"Content-Disposition": f'attachment; filename="highrise_bots_backup_{_now_ms()}.json"'},
    )


@api_bp.route("/backup/import", methods=["POST"])
@require_auth_if_enabled
def import_backup():
    data = request.get_json(silent=True) or {}
    try:
        count = _db().import_backup(data)
        return jsonify({
            "success": True,
            "message": f"تم استرجاع عدد {count} بوت وإعداداتهم ورقصاتهم وأطقمهم بنجاح!",
            "botsCount": count,
        })
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception:
        current_app.logger.exception("Backup import failed")
        return jsonify({"error": "فشل استرجاع النسخة الاحتياطية"}), 500


@api_bp.route("/database/migrate-json", methods=["POST"])
@require_auth_if_enabled
def migrate_json_endpoint():
    data = request.get_json(silent=True) or {}
    legacy_dir = str(data.get("dataDir") or current_app.config.get("LEGACY_DATA_DIR") or "").strip()
    if not legacy_dir:
        return jsonify({"success": False, "error": "يرجى تحديد مسار مجلد data/ القديم"}), 400
    try:
        stats = migrate_legacy_json_directory(_db(), legacy_dir)
        return jsonify({"success": True, "stats": stats})
    except FileNotFoundError as exc:
        return jsonify({"success": False, "error": str(exc)}), 404
    except Exception:
        current_app.logger.exception("JSON migration error")
        return jsonify({"success": False, "error": "فشلت عملية ترحيل بيانات JSON إلى SQLite"}), 500


# ================= GEMINI AI CHAT =================


@api_bp.route("/ai/chat/stream", methods=["POST"])
@require_auth_if_enabled
def ai_chat_stream():
    data = request.get_json(silent=True) or {}
    message = data.get("message")
    history = data.get("history")
    if not message or not isinstance(message, str) or not message.strip():
        return jsonify({"error": "الرجاء كتابة رسالة صحيحة."}), 400

    api_key = current_app.config.get("GEMINI_API_KEY", "")
    start = time.time()

    def generate():
        try:
            for chunk_txt in stream_chat_reply(api_key, message, history):
                yield f"data: {json.dumps({'text': chunk_txt}, ensure_ascii=False)}\n\n"
            yield f"data: {json.dumps({'done': True, 'timeMs': int((time.time() - start) * 1000)})}\n\n"
        except Exception as exc:
            current_app.logger.exception("AI stream error")
            yield f"data: {json.dumps({'error': str(exc)}, ensure_ascii=False)}\n\n"

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream; charset=utf-8",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )


@api_bp.route("/ai/chat", methods=["POST"])
@require_auth_if_enabled
def ai_chat():
    data = request.get_json(silent=True) or {}
    message = data.get("message")
    history = data.get("history")
    if not message or not isinstance(message, str) or not message.strip():
        return jsonify({"error": "الرجاء كتابة رسالة صحيحة."}), 400

    api_key = current_app.config.get("GEMINI_API_KEY", "")
    start = time.time()
    try:
        reply = generate_chat_reply(api_key, message, history)
        return jsonify({"reply": reply, "timeMs": int((time.time() - start) * 1000)})
    except Exception as exc:
        current_app.logger.exception("AI chat error")
        return jsonify({"error": str(exc)}), 500
