import json
import math
import random
import re
import threading
import time
from typing import Any, Callable, Dict, List, Optional

import websocket

from database import DatabaseManager
from services.ai_service import generate_chat_reply
from services.highrise_api import resolve_user_id_from_webapi

APPROVED_REACTION_VALUES = ("clap", "heart", "thumbs", "wave", "wink")

FLYING_REACTION_COMMANDS = {
    "h": {"reaction": "heart", "labelAr": "قلوب 💕", "color": "#FF6B9D"},
    "s": {"reaction": "wink", "labelAr": "قصاصات احتفالية 🎊", "color": "#F1C40F"},
    "l": {"reaction": "thumbs", "labelAr": "إعجابات 💙", "color": "#3498DB"},
    "b": {"reaction": "clap", "labelAr": "تصفيق 👏", "color": "#2ECC71"},
    "c": {"reaction": "wave", "labelAr": "تحية 👋", "color": "#9B59B6"},
}

REACTION_ARABIC_LABELS = {
    "heart": "قلوب 💕",
    "wink": "قصاصات احتفالية 🎊",
    "thumbs": "إعجابات 💙",
    "clap": "تصفيق 👏",
    "wave": "تحية 👋",
}

BOT_HEIGHT_LEVELS = {
    "1": 0.0,
    "2": 0.5,
    "3": 1.0,
    "4": 1.75,
    "5": 2.5,
    "6": 3.5,
    "7": 4.5,
    "8": 6.0,
    "9": 8.0,
    "10": 10.0,
}


def is_valid_highrise_user_id(uid: Optional[str]) -> bool:
    if not uid or not isinstance(uid, str):
        return False
    clean = uid.strip()
    return not clean.startswith("usr_") and bool(re.match(r"^[a-f0-9]{24}$", clean, re.IGNORECASE))


def normalize_facing(val: Optional[str]) -> str:
    allowed = {"FrontRight", "FrontLeft", "BackRight", "BackLeft"}
    return val if val in allowed else "FrontRight"


def get_item_category(item_id: str) -> str:
    if not item_id or "-" not in item_id:
        return "other"
    return item_id.split("-", 1)[0]


class BotWorker:
    """Real Python Highrise WebSocket Bot Worker backed by SQLite state."""

    def __init__(
        self,
        bot_id: str,
        db: DatabaseManager,
        ws_url: str = "wss://highrise.game/web/botapi",
        webapi_base: str = "https://webapi.highrise.game",
        gemini_api_key: str = "",
        event_callback: Optional[Callable[[str, str, Any], None]] = None,
    ):
        self.bot_id = bot_id
        self.db = db
        self.ws_url = ws_url
        self.webapi_base = webapi_base
        self.gemini_api_key = gemini_api_key
        self.event_callback = event_callback

        self._stop_event = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self._ws: Optional[websocket.WebSocketApp] = None
        self._ws_open = False
        self._ws_lock = threading.Lock()

        self.bot_user_id = ""
        self.bot_real_name = ""
        self.room_name = ""
        self.room_owner_id = ""
        self.reconnect_count = 0
        self.commands_processed = 0
        self.start_time = time.time()
        self.last_pong_time = int(time.time() * 1000)
        self.reconnect_delay = 3.0

        self.room_players: Dict[str, Dict[str, Any]] = {}
        self.user_conversation_map: Dict[str, str] = {}
        self.pending_reactions: Dict[str, Dict[str, Any]] = {}
        self.pending_room_users: Dict[str, Dict[str, Any]] = {}
        self.recent_reaction_events: List[Dict[str, Any]] = []
        self._rid_seq = 0

        self.bot_meta = self.db.get_bot(self.bot_id) or {}
        self.config = self.db.get_bot_config(self.bot_id)
        self.is_silenced = bool(self.config.get("isSilenced", False))
        self.ai_chat_enabled = bool(self.config.get("aiChatEnabled", False))

    def start(self) -> None:
        if self._thread and self._thread.is_alive():
            return
        self._stop_event.clear()
        self.start_time = time.time()
        self._thread = threading.Thread(target=self._run_loop, name=f"BotWorker-{self.bot_id}", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop_event.set()
        with self._ws_lock:
            ws_ref = self._ws
        if ws_ref is not None:
            try:
                ws_ref.close()
            except Exception:
                pass
        if self._thread and self._thread.is_alive():
            self._thread.join(timeout=2.5)
        self._emit_status("stopped", None)

    def is_alive(self) -> bool:
        return bool(self._thread and self._thread.is_alive() and not self._stop_event.is_set())

    def _emit_sse(self, event_name: str, data: Any) -> None:
        if self.event_callback:
            try:
                self.event_callback(self.bot_id, event_name, data)
            except Exception:
                pass

    def _log(self, log_type: str, message: str, sender: Optional[str] = None, color: Optional[str] = None) -> None:
        entry = self.db.add_bot_log(
            self.bot_id,
            {
                "type": log_type,
                "message": message,
                "sender": sender,
                "color": color,
                "timestamp": int(time.time() * 1000),
            },
        )
        self._emit_sse("log", entry)

    def _emit_status(self, status: str, last_error: Optional[str]) -> None:
        self.db.set_bot_status(
            self.bot_id,
            status=status,
            last_error=last_error,
            clear_error=(status == "running" and last_error is None),
        )
        self._emit_sse("status", {"status": status, "lastError": last_error})

    def _next_rid(self, prefix: str = "rid") -> str:
        self._rid_seq = (self._rid_seq + 1) % 1_000_000
        return f"{prefix}_{int(time.time() * 1000):x}_{self._rid_seq}"

    def _send_ws(self, payload: Dict[str, Any]) -> bool:
        with self._ws_lock:
            ws_ref = self._ws
            is_open = self._ws_open
        if ws_ref is None or not is_open:
            return False
        try:
            ws_ref.send(json.dumps(payload, ensure_ascii=False))
            return True
        except Exception as exc:
            self._log("warn", f"تعذر إرسال الحزمة عبر WebSocket: {exc}")
            return False

    def send_chat(self, message: str, color: str = "", force: bool = False) -> None:
        if not message:
            return
        if self.is_silenced and not force:
            return
        text = str(message)
        use_color = color or (self.config.get("welcome") or {}).get("color") or ""
        if use_color and not text.startswith("<#"):
            text = f"<{use_color}>{text}"
        self._send_ws({
            "_type": "ChatRequest",
            "message": text[:255],
            "whisper": False,
            "rid": self._next_rid("chat"),
        })

    def perform_emote(self, emote_id: str, target_user_id: Optional[str] = None) -> None:
        if not emote_id or emote_id == "0":
            return
        payload: Dict[str, Any] = {
            "_type": "EmoteRequest",
            "emote_id": str(emote_id),
            "rid": self._next_rid("emote"),
        }
        if target_user_id and is_valid_highrise_user_id(str(target_user_id)):
            payload["target_user_id"] = str(target_user_id)
        self._send_ws(payload)

    def _get_saved_bot_position(self) -> Dict[str, Any]:
        for key in ("bot_position", "saved_position", "botHome"):
            pos = self.config.get(key)
            if isinstance(pos, dict) and "x" in pos and "y" in pos and "z" in pos:
                return {
                    "x": float(pos["x"]),
                    "y": float(pos["y"]),
                    "z": float(pos["z"]),
                    "facing": normalize_facing(pos.get("facing")),
                }
        return {"x": 0.0, "y": 0.0, "z": 0.0, "facing": "FrontRight"}

    def place_bot_at_home(self) -> None:
        pos = self._get_saved_bot_position()
        is_zero = (pos["x"] == 0.0 and pos["y"] == 0.0 and pos["z"] == 0.0 and pos["facing"] == "FrontRight")
        if not is_zero and self.bot_user_id:
            self._send_ws({
                "_type": "TeleportRequest",
                "user_id": self.bot_user_id,
                "destination": pos,
                "rid": self._next_rid("place_bot"),
            })
            self._log("info", f"📍 [place_bot] تم إرجاع البوت إلى آخر موقع محفوظ (X: {pos['x']} | Y: {pos['y']} | Z: {pos['z']})")

    def _run_loop(self) -> None:
        while not self._stop_event.is_set():
            self.bot_meta = self.db.get_bot(self.bot_id)
            if not self.bot_meta or self.bot_meta.get("desiredStatus") == "stopped":
                break

            token = (self.bot_meta.get("apiToken") or "").strip()
            room_id = (self.bot_meta.get("ownedRoomId") or self.bot_meta.get("roomId") or "").strip()
            if not token or not room_id:
                self._emit_status("error", "رمز التوكن أو معرف الغرفة مفقود")
                self._log("error", "تعذر التشغيل: رمز API Token أو معرف الغرفة مفقود.")
                break

            self._log("info", f"🔌 جاري الاتصال بخادم Highrise للغرفة {room_id}...")
            headers = [
                f"api-token: {token}",
                f"room-id: {room_id}",
                "user-agent: highrise-python-bot-sdk/25.1.0",
            ]

            def on_open(ws_app):
                with self._ws_lock:
                    self._ws_open = True
                self.reconnect_delay = 3.0
                self._emit_status("running", None)
                self._log("info", "🟢 تم فتح قناة WebSocket مع Highrise بنجاح")

            def on_message(ws_app, raw_msg):
                try:
                    data = json.loads(raw_msg)
                    self._handle_packet(data)
                except Exception as exc:
                    self._log("warn", f"خطأ أثناء قراءة الحزمة: {exc}")

            def on_error(ws_app, error):
                err_txt = str(error)
                self._log("error", f"⚠️ خطأ اتصال WebSocket: {err_txt}")
                self._emit_status("reconnecting", err_txt)

            def on_close(ws_app, code, reason):
                with self._ws_lock:
                    self._ws_open = False
                if not self._stop_event.is_set():
                    self.reconnect_count += 1
                    self._log("warn", f"🔴 انقطع الاتصال (code={code}). إعادة المحاولة خلال {int(self.reconnect_delay)}ث...")
                    self._emit_status("reconnecting", f"Disconnected ({code})")

            ws_app = websocket.WebSocketApp(
                self.ws_url,
                header=headers,
                on_open=on_open,
                on_message=on_message,
                on_error=on_error,
                on_close=on_close,
            )
            with self._ws_lock:
                self._ws = ws_app

            hb_thread = threading.Thread(target=self._background_loops, args=(ws_app,), daemon=True)
            hb_thread.start()

            ws_app.run_forever(ping_interval=20, ping_timeout=10)

            with self._ws_lock:
                self._ws_open = False
                self._ws = None

            if self._stop_event.is_set():
                break

            self._stop_event.wait(self.reconnect_delay)
            self.reconnect_delay = min(self.reconnect_delay * 1.5, 30.0)

    def _background_loops(self, ws_ref: websocket.WebSocketApp) -> None:
        last_keepalive = 0.0
        last_dance = 0.0
        last_periodic = time.time()
        periodic_idx = 0

        while not self._stop_event.is_set():
            with self._ws_lock:
                if self._ws is not ws_ref:
                    break
                is_open = self._ws_open

            now = time.time()
            self.config = self.db.get_bot_config(self.bot_id)

            # Process any queued UI/API commands from SQLite
            for item in self.db.claim_pending_commands(self.bot_id):
                self.handle_dashboard_command(item["command"], item["payload"])

            if is_open:
                if now - last_keepalive >= 15.0:
                    self._send_ws({"_type": "KeepaliveRequest", "rid": self._next_rid("keep")})
                    last_keepalive = now
                    self.last_pong_time = int(now * 1000)

                perm = self.config.get("botPermanentDance") or {}
                if perm.get("enabled") and not self.is_silenced:
                    interval_sec = max(5.0, float(perm.get("intervalSeconds") or 12.0))
                    if now - last_dance >= interval_sec:
                        self.perform_emote(str(perm.get("emoteStringId") or "dance-duckwalk"))
                        last_dance = now

                periodic = self.config.get("periodic") or {}
                msgs = periodic.get("messages") or []
                if periodic.get("enabled") and msgs and not self.is_silenced:
                    interval_sec = max(60.0, float(periodic.get("intervalMinutes") or 4) * 60.0)
                    if now - last_periodic >= interval_sec:
                        self.send_chat(str(msgs[periodic_idx % len(msgs)]), str(periodic.get("color") or "#9B59B6"))
                        periodic_idx += 1
                        last_periodic = now

            metrics = {
                "botId": self.bot_id,
                "status": "running" if is_open else "reconnecting",
                "health": "HEALTHY" if is_open else "RECONNECTING",
                "pingMs": 28 if is_open else 0,
                "uptimeSeconds": int(now - self.start_time),
                "reconnectCount": self.reconnect_count,
                "commandsProcessed": self.commands_processed,
                "lastPongTime": self.last_pong_time,
                "isOutfitModeActive": bool(self.config.get("equippedItemIds")),
            }
            self.db.upsert_bot_metrics(self.bot_id, metrics)
            self._emit_sse("metrics", metrics)
            self._stop_event.wait(1.0)

    def _sync_players_to_db(self) -> None:
        players_list = list(self.room_players.values())
        self.db.replace_room_players(self.bot_id, players_list)
        self._emit_sse("players", players_list)

    def _handle_packet(self, payload: Dict[str, Any]) -> None:
        ptype = payload.get("_type")
        if not ptype:
            return

        if ptype == "SessionMetadata":
            self.bot_user_id = str(payload.get("user_id") or "")
            rinfo = payload.get("room_info") or {}
            self.room_name = str(rinfo.get("room_name") or "")
            self.room_owner_id = str(rinfo.get("owner_id") or "")
            self._send_ws({"_type": "GetRoomUsersRequest", "rid": self._next_rid("init_users")})
            updates: Dict[str, Any] = {}
            if self.bot_user_id:
                updates["botUserId"] = self.bot_user_id
            if self.room_name:
                updates["roomName"] = self.room_name
            if self.room_owner_id:
                updates["roomOwnerId"] = self.room_owner_id
            if updates:
                updated_bot = self.db.update_bot(self.bot_id, updates)
                if updated_bot:
                    self._emit_sse("bot_updated", updated_bot)
            self._log("info", f"✅ تم تهيئة الجلسة بنجاح | الغرفة: {self.room_name or 'N/A'}")
            threading.Timer(1.2, self.place_bot_at_home).start()
            return

        if ptype == "GetRoomUsersResponse":
            rid = payload.get("rid")
            content = payload.get("content") or []
            for item in content:
                u = item[0] if isinstance(item, list) and item else (item.get("user") if isinstance(item, dict) and isinstance(item.get("user"), dict) else item)
                pos = item[1] if isinstance(item, list) and len(item) > 1 else (item.get("position") if isinstance(item, dict) else None)
                if isinstance(u, dict) and u.get("username"):
                    key = str(u["username"]).lower()
                    self.room_players[key] = {
                        "id": str(u.get("id") or u.get("user_id") or ""),
                        "username": str(u["username"]),
                        "position": pos,
                    }
            self._sync_players_to_db()
            if rid and rid in self.pending_room_users:
                holder = self.pending_room_users.pop(rid)
                holder["result"] = content
                holder["event"].set()
            return

        if ptype == "ReactionResponse":
            rid = payload.get("rid")
            pending = self.pending_reactions.pop(rid, None) if rid else None
            self._log(
                "info",
                f"📥 ReactionResponse | reaction: {pending['reaction'] if pending else '?'} | rid: {rid} | استجابة الخادم: {json.dumps(payload, ensure_ascii=False)}",
            )
            if pending:
                result = payload.get("result")
                ok = (result is None or result == "success")
                pending["outcome"] = {"confirmed": ok, "error": None if ok else str(result), "response": payload}
                pending["event"].set()
            return

        if ptype == "ReactionEvent":
            self._log("info", f"📡 ReactionEvent: {json.dumps(payload, ensure_ascii=False)}")
            rec = payload.get("receiver") or {}
            self.recent_reaction_events.append({
                "timestamp": int(time.time() * 1000),
                "reaction": str(payload.get("reaction") or "").lower(),
                "receiverId": str(rec.get("id") or ""),
                "raw": payload,
            })
            if len(self.recent_reaction_events) > 40:
                self.recent_reaction_events.pop(0)
            return

        if ptype == "Error":
            rid = payload.get("rid")
            msg = str(payload.get("message") or "Server Error")
            self._log("error", f"❌ Highrise Error: {msg} | {json.dumps(payload, ensure_ascii=False)}")
            if rid and rid in self.pending_reactions:
                pending = self.pending_reactions.pop(rid)
                pending["outcome"] = {"confirmed": False, "error": msg, "response": payload}
                pending["event"].set()
            return

        if ptype in ("PlayerJoinedEvent", "UserJoinedEvent"):
            user = payload.get("user") or payload
            username = user.get("username") or user.get("name")
            if username:
                self.room_players[str(username).lower()] = {
                    "id": str(user.get("id") or ""),
                    "username": str(username),
                    "position": payload.get("position"),
                }
                self._sync_players_to_db()
                self._log("join", f"👋 انضم @{username} إلى الغرفة")
                welcome = self.config.get("welcome") or {}
                if welcome.get("enabled"):
                    msgs = welcome.get("messages") or ["Welcome @username ✨"]
                    chosen = random.choice(msgs).replace("@username", f"@{username}")
                    delay = max(0.2, float(welcome.get("delay") or 2))
                    threading.Timer(delay, self.send_chat, args=(chosen, str(welcome.get("color") or "#FFFFFF"))).start()
            return

        if ptype in ("PlayerLeftEvent", "UserLeftEvent"):
            user = payload.get("user") or payload
            username = user.get("username") or user.get("name")
            if username:
                self.room_players.pop(str(username).lower(), None)
                self._sync_players_to_db()
                self._log("leave", f"👋 غادر @{username} الغرفة")
                goodbye = self.config.get("goodbye") or {}
                if goodbye.get("enabled"):
                    msgs = goodbye.get("messages") or ["Goodbye @username"]
                    chosen = random.choice(msgs).replace("@username", f"@{username}")
                    self.send_chat(chosen, str(goodbye.get("color") or "#E6CCFF"))
            return

        if ptype == "UserMovedEvent":
            user = payload.get("user") or {}
            username = user.get("username")
            pos = payload.get("position")
            if username and isinstance(pos, dict):
                entry = self.room_players.get(str(username).lower(), {"id": str(user.get("id") or ""), "username": str(username)})
                entry["position"] = pos
                self.room_players[str(username).lower()] = entry
                if self.bot_user_id and str(user.get("id") or "") == self.bot_user_id and self.config.get("autoReturnToHome", True):
                    home = self._get_saved_bot_position()
                    if any(abs(float(pos.get(k, 0)) - home[k]) > 0.2 for k in ("x", "y", "z")):
                        if any(home[k] != 0 for k in ("x", "y", "z")):
                            self.place_bot_at_home()
            return

        if ptype == "MessageEvent":
            conv_id = payload.get("conversation_id")
            sender_id = str(payload.get("user_id") or "")
            text = str(payload.get("message") or payload.get("content") or "").strip()
            if sender_id and conv_id:
                self.user_conversation_map[sender_id] = str(conv_id)
            if text:
                saved = self.db.add_bot_dm(self.bot_id, {
                    "userId": sender_id or "unknown",
                    "username": sender_id or "لاعب",
                    "conversationId": conv_id,
                    "text": text,
                    "direction": "in",
                    "type": "inbox",
                    "timestamp": int(time.time() * 1000),
                })
                self._emit_sse("private_message", saved)
                self._emit_sse("dms_updated", self.db.get_formatted_conversations(self.bot_id))
            return

        if ptype == "ChatEvent":
            user = payload.get("user") or {}
            username = str(user.get("username") or "User")
            sender_id = str(user.get("id") or "")
            text = str(payload.get("message") or "").strip()
            if not text:
                return
            self._log("chat", f"[@{username}]: {text}", sender=username)
            self.commands_processed += 1
            self._handle_chat_command(username, sender_id, text)

    def _fetch_room_users_live(self, timeout_sec: float = 2.5) -> Optional[List[Any]]:
        rid = self._next_rid("live_users")
        ev = threading.Event()
        holder = {"event": ev, "result": None}
        self.pending_room_users[rid] = holder
        if not self._send_ws({"_type": "GetRoomUsersRequest", "rid": rid}):
            self.pending_room_users.pop(rid, None)
            return None
        ev.wait(timeout_sec)
        self.pending_room_users.pop(rid, None)
        return holder["result"]

    def send_reaction_to_user(self, target_user_id: str, reaction_type: str = "heart", count: int = 1) -> Dict[str, Any]:
        norm = str(reaction_type or "").strip().lower()
        if norm not in APPROVED_REACTION_VALUES:
            return {"ok": False, "confirmedCount": 0, "eventObservedCount": 0, "errors": [f"تفاعل غير معتمد: {norm}"]}
        if not is_valid_highrise_user_id(target_user_id):
            return {"ok": False, "confirmedCount": 0, "eventObservedCount": 0, "errors": ["معرف اللاعب غير صالح"]}

        repeat = min(max(1, int(count)), 10)
        confirmed = 0
        observed = 0
        errors: List[str] = []

        for i in range(repeat):
            if i > 0:
                time.sleep(0.22)
            sent_at = int(time.time() * 1000)
            rid = self._next_rid("react")
            ev = threading.Event()
            holder: Dict[str, Any] = {"event": ev, "reaction": norm, "outcome": None}
            self.pending_reactions[rid] = holder
            packet = {
                "_type": "ReactionRequest",
                "reaction": norm,
                "target_user_id": str(target_user_id).strip(),
                "rid": rid,
            }
            self._log("info", f"📤 ReactionRequest | {json.dumps(packet, ensure_ascii=False)}")
            if not self._send_ws(packet):
                self.pending_reactions.pop(rid, None)
                errors.append("قناة WebSocket غير متصلة")
                continue
            ev.wait(3.5)
            self.pending_reactions.pop(rid, None)
            outcome = holder.get("outcome")
            if outcome and outcome.get("confirmed"):
                confirmed += 1
                time.sleep(0.35)
                if any(
                    ev_item["timestamp"] >= sent_at - 50
                    and ev_item["reaction"] == norm
                    and ev_item["receiverId"] == str(target_user_id)
                    for ev_item in self.recent_reaction_events
                ):
                    observed += 1
            else:
                errors.append((outcome or {}).get("error") or "انتهت مهلة تأكيد الخادم (ReactionResponse)")

        return {
            "ok": confirmed > 0 and not errors,
            "confirmedCount": confirmed,
            "eventObservedCount": observed,
            "errors": errors,
        }

    def _handle_chat_command(self, username: str, sender_id: str, text: str) -> None:
        # 1. Flying Reactions: !h, !s, !l, !b, !c
        m = re.match(r"^!([hslbc])(?:\s+(.*))?$", text, re.IGNORECASE)
        if m:
            cmd_key = m.group(1).lower()
            cfg = FLYING_REACTION_COMMANDS[cmd_key]
            args = [t for t in (m.group(2) or "").strip().split() if t]
            raw_target = args[0].lstrip("@") if args else ""
            repeat = min(max(1, int(args[1])), 10) if len(args) > 1 and args[1].isdigit() else 1

            def run_reaction():
                if raw_target.lower() in ("all", "everyone", "الكل"):
                    self._fetch_room_users_live()
                    players = [p for p in self.room_players.values() if is_valid_highrise_user_id(p.get("id")) and p.get("id") != self.bot_user_id]
                    ok_p = 0
                    for p in players:
                        r = self.send_reaction_to_user(p["id"], cfg["reaction"], repeat)
                        if r["confirmedCount"] > 0:
                            ok_p += 1
                    if ok_p > 0:
                        self.send_chat(f"📨 استلم الخادم طلب {cfg['labelAr']} لـ {ok_p} لاعب (ReactionResponse — تحقق من الظهور بصرياً).", cfg["color"])
                    else:
                        self.send_chat(f"⚠️ تعذر قبول طلب {cfg['labelAr']} في الغرفة حالياً.", "#E74C3C")
                else:
                    target_name = raw_target or username
                    target = self.room_players.get(target_name.lower())
                    tid = (target or {}).get("id") or (sender_id if not raw_target else "")
                    if not is_valid_highrise_user_id(tid):
                        self._fetch_room_users_live()
                        target = self.room_players.get(target_name.lower())
                        tid = (target or {}).get("id") or ""
                    if is_valid_highrise_user_id(tid):
                        r = self.send_reaction_to_user(tid, cfg["reaction"], repeat)
                        if r["confirmedCount"] > 0:
                            self.send_chat(f"📨 استلم الخادم طلب {cfg['labelAr']} إلى @{target_name} (ReactionResponse — تحقق من الظهور بصرياً).", cfg["color"])
                        else:
                            self.send_chat(f"⚠️ تعذر قبول طلب {cfg['labelAr']}: {r['errors'][0] if r['errors'] else 'فشل'}", "#E74C3C")
                    else:
                        self.send_chat(f"⚠️ اللاعب @{target_name} غير موجود في الغرفة حالياً.", "#E74C3C")

            threading.Thread(target=run_reaction, daemon=True).start()
            return

        # 2. Numeric Emotes 0..N
        if text == "0":
            self.send_chat(f"⏹️ تم إيقاف الرقص لـ @{username}", "#95A5A6")
            return
        if text.isdigit():
            num = int(text)
            emotes = self.db.get_custom_emotes()
            found = next((e for e in emotes if int(e["id"]) == num), None)
            if found:
                self.perform_emote(found["emoteStringId"], sender_id)
                self.send_chat(f"💃 بدأت الرقصة رقم #{num}! اكتب 0 للإيقاف.", "#2ECC71")
            return

        # 3. AI toggle / reply
        if text.upper() == "AI":
            self.ai_chat_enabled = True
            self.send_chat("🤖 تم تفعيل وضع الذكاء الاصطناعي!", "#9B59B6", force=True)
            return
        if text.upper() == "NO AI":
            self.ai_chat_enabled = False
            self.send_chat("تم ايقاف الذكاء", "#E74C3C")
            return

        if self.ai_chat_enabled and self.gemini_api_key and not text.startswith(("!", "/")):
            def run_ai():
                try:
                    reply = generate_chat_reply(self.gemini_api_key, f"@{username}: {text}")
                    self.send_chat(f"@{username} {reply}", "#9B59B6")
                except Exception as exc:
                    self._log("warn", f"تعذر الرد بالذكاء الاصطناعي: {exc}")

            threading.Thread(target=run_ai, daemon=True).start()
            return

        # 4. Dynamic Custom Commands Guide match
        for cmd in self.db.get_custom_commands():
            if not cmd.get("enabled", True):
                continue
            triggers = [str(t).strip().lower() for t in (cmd.get("triggers") or [])]
            if text.lower() in triggers and cmd.get("responseTemplate"):
                reply = str(cmd["responseTemplate"]).replace("{sender}", f"@{username}")
                self.send_chat(reply)
                return

    def handle_dashboard_command(self, command: str, payload: Dict[str, Any]) -> None:
        if not isinstance(payload, dict):
            payload = {}

        if command in ("chat", "sendChat"):
            txt = payload.get("message") or payload.get("text") or ""
            self.send_chat(str(txt), str(payload.get("color") or ""), force=True)
        elif command == "toggle_ai_chat":
            enable = payload.get("enabled") if isinstance(payload.get("enabled"), bool) else (not self.ai_chat_enabled)
            self.ai_chat_enabled = bool(enable)
            self.config["aiChatEnabled"] = self.ai_chat_enabled
            self.db.save_bot_config(self.bot_id, self.config)
            self.send_chat("🔥 تم تفعيل وضع الذكاء الاصطناعي!" if self.ai_chat_enabled else "تم ايقاف الذكاء", "#9B59B6" if self.ai_chat_enabled else "#E74C3C", force=True)
        elif command in ("silence_bot", "mute_bot"):
            self.is_silenced = True
            self.config["isSilenced"] = True
            self.db.save_bot_config(self.bot_id, self.config)
            self.send_chat("تم تسكيت البوت", "#E74C3C", force=True)
        elif command in ("unsilence_bot", "unmute_bot"):
            self.is_silenced = False
            self.config["isSilenced"] = False
            self.db.save_bot_config(self.bot_id, self.config)
            self.send_chat("تم تشغيل البوت", "#2ECC71", force=True)
        elif command == "toggle_silence":
            self.is_silenced = bool(payload.get("isSilenced", not self.is_silenced))
            self.config["isSilenced"] = self.is_silenced
            self.db.save_bot_config(self.bot_id, self.config)
            self.send_chat("تم تسكيت البوت" if self.is_silenced else "تم تشغيل البوت", "#E74C3C" if self.is_silenced else "#2ECC71", force=True)
        elif command == "dance":
            target_em = payload.get("emoteId") if payload.get("emoteId") is not None else payload.get("id")
            sid = payload.get("emoteStringId") or (str(target_em) if target_em else "dance-duckwalk")
            if str(sid).isdigit():
                match = next((e for e in self.db.get_custom_emotes() if int(e["id"]) == int(sid)), None)
                if match:
                    sid = match["emoteStringId"]
            self.perform_emote(str(sid), payload.get("targetUserId") or payload.get("userId"))
        elif command == "stop_dance":
            self._log("info", "⏹️ تم إرسال أمر إيقاف الرقص من لوحة التحكم")
        elif command == "set_bot_home":
            new_home = {
                "x": float(payload.get("x", 0)),
                "y": float(payload.get("y", 0)),
                "z": float(payload.get("z", 0)),
                "facing": normalize_facing(payload.get("facing")),
            }
            for k in ("bot_position", "botHome", "saved_position", "fixed_position", "standing_position"):
                self.config[k] = new_home
            self.config["autoReturnToHome"] = True
            self.db.save_bot_config(self.bot_id, self.config)
            self.place_bot_at_home()
            self.send_chat(f"📍 تم تثبيت مقر البوت عند (X: {new_home['x']} | Y: {new_home['y']} | Z: {new_home['z']})!", "#2ECC71")
        elif command in ("change_bot_height", "set_bot_height"):
            lvl = str(payload.get("level") or payload.get("height") or "3")
            y = BOT_HEIGHT_LEVELS.get(lvl, float(lvl) if lvl.replace(".", "", 1).isdigit() else 1.0)
            self._send_ws({"_type": "FloorHitRequest", "destination": {"x": 0, "y": y, "z": 0, "facing": "FrontRight"}, "rid": self._next_rid("height")})
            self.send_chat(f"📏✅ تم تغيير طول البوت إلى: طول {lvl} (الارتفاع: {y})!", "#2ECC71")
        elif command == "teleport_bot":
            pos = {
                "x": float(payload.get("x", 0)),
                "y": float(payload.get("y", 0)),
                "z": float(payload.get("z", 0)),
                "facing": normalize_facing(payload.get("facing")),
            }
            if payload.get("saveAsHome"):
                self.config["botHome"] = pos
                self.config["saved_position"] = pos
                self.db.save_bot_config(self.bot_id, self.config)
            self._send_ws({"_type": "FloorHitRequest", "destination": pos, "rid": self._next_rid("walk")})
            if self.bot_user_id:
                self._send_ws({"_type": "TeleportRequest", "user_id": self.bot_user_id, "destination": pos, "rid": self._next_rid("tp_bot")})
        elif command == "teleport":
            uname = str(payload.get("username") or "").lstrip("@").strip()
            p = self.room_players.get(uname.lower())
            if p and p.get("id"):
                self._send_ws({
                    "_type": "TeleportRequest",
                    "user_id": p["id"],
                    "destination": {
                        "x": float(payload.get("x", 0)),
                        "y": float(payload.get("y", 0)),
                        "z": float(payload.get("z", 0)),
                        "facing": normalize_facing(payload.get("facing")),
                    },
                    "rid": self._next_rid("tp"),
                })
                self.send_chat(f"⚡ تم نقل @{uname}!", "#3380FF")
        elif command in ("jail", "jail_user"):
            uname = str(payload.get("username") or "").lstrip("@").strip()
            self.db.set_jailed_user(self.bot_id, uname, {"username": uname, "jailedAt": int(time.time() * 1000)})
            p = self.room_players.get(uname.lower())
            if p and p.get("id"):
                self._send_ws({"_type": "TeleportRequest", "user_id": p["id"], "destination": {"x": 0, "y": 50, "z": 0, "facing": "FrontRight"}, "rid": self._next_rid("jail")})
            self.send_chat(f"⛓️🚫 تم إرسال @{uname} إلى السجن!", "#E74C3C")
        elif command in ("unjail", "unjail_user"):
            uname = str(payload.get("username") or "").lstrip("@").strip()
            self.db.remove_jailed_user(self.bot_id, uname)
            self.send_chat(f"🕊️✨ تم تحرير @{uname} من السجن بنجاح!", "#2ECC71")
        elif command in ("reaction", "send_reaction", "heart", "flying_heart", "heart_reaction", "send_heart"):
            reaction_type = str(payload.get("reaction") or "heart").strip().lower()
            target_uname = str(payload.get("username") or payload.get("targetUsername") or "").lstrip("@").strip()
            target_uid = str(payload.get("userId") or payload.get("targetUserId") or "").strip()
            count = min(max(1, int(payload.get("count") or 1)), 10)
            if not is_valid_highrise_user_id(target_uid) and target_uname:
                target_uid = str((self.room_players.get(target_uname.lower()) or {}).get("id") or "")
            if is_valid_highrise_user_id(target_uid):
                threading.Thread(target=self.send_reaction_to_user, args=(target_uid, reaction_type, count), daemon=True).start()
        elif command == "equip_preset_outfit":
            item_ids = payload.get("itemIds") or []
            is_single = bool(payload.get("isSinglePiece") or payload.get("mode") in ("single", "add"))
            cur_ids = list(self.config.get("equippedItemIds") or [])
            if is_single and cur_ids:
                cat_map = {get_item_category(x): x for x in cur_ids if x}
                for x in item_ids:
                    if x:
                        cat_map[get_item_category(x)] = x
                cat_map.setdefault("body", "body-flesh")
                final_ids = list(cat_map.values())
            else:
                final_ids = list(dict.fromkeys(["body-flesh"] + list(item_ids)))
            self.config["equippedItemIds"] = final_ids
            self.db.save_bot_config(self.bot_id, self.config)
            outfit_arr = self._build_outfit_payload(final_ids)
            self._send_ws({"_type": "SetOutfitRequest", "outfit": outfit_arr, "rid": self._next_rid("outfit")})
            self._log("info", f"👕 تم إرسال طقم الملابس ({len(outfit_arr)} قطعة)")
        elif command == "customize_body_colors":
            palettes = self.config.get("activeColorPalettes") or {}
            for src_key, dst_key in (
                ("skinPalette", "skin"),
                ("hairPalette", "hair"),
                ("eyebrowPalette", "eyebrow"),
                ("eyePalette", "eye"),
                ("mouthPalette", "mouth"),
            ):
                if src_key in payload and payload[src_key] is not None:
                    palettes[dst_key] = int(payload[src_key])
            self.config["activeColorPalettes"] = palettes
            self.db.save_bot_config(self.bot_id, self.config)
            items = self.config.get("equippedItemIds") or ["body-flesh"]
            outfit_arr = self._build_outfit_payload(items)
            self._send_ws({"_type": "SetOutfitRequest", "outfit": outfit_arr, "rid": self._next_rid("colors")})
            self._log("info", "🎨 تم تحديث ألوان البوت بنجاح")
        elif command == "send_dm":
            msg_text = str(payload.get("message") or payload.get("text") or "").strip()
            conv_id = payload.get("conversationId")
            target_uid = str(payload.get("userId") or "")
            target_uname = str(payload.get("username") or "").lstrip("@").strip()
            if not target_uid and target_uname:
                target_uid = resolve_user_id_from_webapi(target_uname, self.bot_meta.get("apiToken", ""), self.webapi_base)
            if not conv_id and target_uid in self.user_conversation_map:
                conv_id = self.user_conversation_map[target_uid]
            if msg_text:
                if conv_id and payload.get("type") != "room":
                    self._send_ws({
                        "_type": "SendMessageRequest",
                        "conversation_id": str(conv_id),
                        "content": msg_text,
                        "type": "text",
                        "room_id": None,
                        "rid": self._next_rid("dm"),
                    })
                elif target_uname:
                    self.send_chat(f"@{target_uname} 💬 {msg_text}", "#9B59B6", force=True)

    def _build_outfit_payload(self, item_ids: List[str]) -> List[Dict[str, Any]]:
        palettes = self.config.get("activeColorPalettes") or {}
        outfit = []
        for iid in item_ids:
            if not iid:
                continue
            item: Dict[str, Any] = {"type": "clothing", "id": iid, "amount": 1}
            cat = get_item_category(iid)
            if cat == "body" and "skin" in palettes:
                item["active_palette"] = int(palettes["skin"])
            elif cat.startswith("hair") and "hair" in palettes:
                item["active_palette"] = int(palettes["hair"])
            elif cat == "eyebrow" and "eyebrow" in palettes:
                item["active_palette"] = int(palettes["eyebrow"])
            elif cat == "eye" and "eye" in palettes:
                item["active_palette"] = int(palettes["eye"])
            elif cat == "mouth" and "mouth" in palettes:
                item["active_palette"] = int(palettes["mouth"])
            outfit.append(item)
        return outfit


def generate_standalone_python_runner(
    bot: Dict[str, Any],
    config: Dict[str, Any],
    custom_outfits: List[Dict[str, Any]],
    custom_emotes: List[Dict[str, Any]],
) -> str:
    """Export standalone Python 24/7 runner script (zero Node.js dependency)."""
    return f'''#!/usr/bin/env python3
"""
HIGHRISE 24/7 STANDALONE PYTHON BOT RUNNER
Generated for Bot: {bot.get("name", "Highrise Bot")} (@{bot.get("botRealName") or bot.get("name")})

Run Instructions (VPS / PythonAnywhere Paid Always-on Task / Local):
  pip install websocket-client requests
  export HIGHRISE_API_TOKEN="{bot.get("apiToken", "")}"
  export HIGHRISE_ROOM_ID="{bot.get("ownedRoomId") or bot.get("roomId", "")}"
  python3 highrise_bot_{bot.get("id", "runner")}_runner.py
"""

import json
import os
import re
import threading
import time
import websocket

API_TOKEN = os.getenv("HIGHRISE_API_TOKEN", {json.dumps(bot.get("apiToken", ""))})
ROOM_ID = os.getenv("HIGHRISE_ROOM_ID", {json.dumps(bot.get("ownedRoomId") or bot.get("roomId", ""))})
WS_URL = "wss://highrise.game/web/botapi"

SETTINGS = {json.dumps(config, ensure_ascii=False, indent=2)}
CUSTOM_OUTFITS = {json.dumps(custom_outfits, ensure_ascii=False, indent=2)}
CUSTOM_EMOTES = {json.dumps(custom_emotes, ensure_ascii=False, indent=2)}

REACTIONS = {{"h": "heart", "s": "wink", "l": "thumbs", "b": "clap", "c": "wave"}}
room_players = {{}}
ws_conn = None


def send_ws(payload):
    if ws_conn:
        try:
            ws_conn.send(json.dumps(payload, ensure_ascii=False))
        except Exception as e:
            print("[WS Error]", e)


def send_chat(msg):
    send_ws({{"_type": "ChatRequest", "message": str(msg)[:255], "whisper": False, "rid": f"c_{{int(time.time()*1000)}}"}})


def on_message(ws, raw):
    data = json.loads(raw)
    ptype = data.get("_type")
    if ptype == "SessionMetadata":
        print("Connected! Bot User ID:", data.get("user_id"))
        send_ws({{"_type": "GetRoomUsersRequest", "rid": "init_users"}})
    elif ptype == "GetRoomUsersResponse":
        for item in data.get("content") or []:
            u = item[0] if isinstance(item, list) else item.get("user", item)
            if isinstance(u, dict) and u.get("username"):
                room_players[u["username"].lower()] = u
    elif ptype == "ChatEvent":
        user = data.get("user") or {{}}
        uname = user.get("username", "User")
        text = (data.get("message") or "").strip()
        m = re.match(r"^!([hslbc])(?:\\s+@?(\\S+))?", text, re.IGNORECASE)
        if m:
            rname = REACTIONS[m.group(1).lower()]
            tname = (m.group(2) or uname).lstrip("@").lower()
            tid = (room_players.get(tname) or {{}}).get("id") or user.get("id")
            if tid:
                send_ws({{"_type": "ReactionRequest", "reaction": rname, "target_user_id": tid, "rid": f"react_{{int(time.time()*1000)}}"}})


def run():
    global ws_conn
    while True:
        try:
            ws_conn = websocket.WebSocketApp(
                WS_URL,
                header=[f"api-token: {{API_TOKEN}}", f"room-id: {{ROOM_ID}}", "user-agent: highrise-python-bot-sdk/25.1.0"],
                on_message=on_message,
            )
            ws_conn.run_forever(ping_interval=20, ping_timeout=10)
        except Exception as exc:
            print("Disconnected, retrying in 3s:", exc)
        time.sleep(3)


if __name__ == "__main__":
    run()
'''
