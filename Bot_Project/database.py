import copy
import json
import os
import re
import sqlite3
import threading
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional, Tuple

from services.defaults import build_default_bot_config, load_seed_defaults


def _now_ms() -> int:
    return int(time.time() * 1000)


class DatabaseManager:
    """Thread-safe SQLite manager with schema versioning, WAL mode, and parameterized queries."""

    def __init__(self, db_path: str):
        self.db_path = str(db_path)
        self._lock = threading.RLock()
        Path(self.db_path).parent.mkdir(parents=True, exist_ok=True)
        self.init_db()

    @contextmanager
    def connection(self):
        conn = sqlite3.connect(self.db_path, timeout=20.0, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        try:
            conn.execute("PRAGMA foreign_keys = ON;")
            conn.execute("PRAGMA journal_mode = WAL;")
            conn.execute("PRAGMA busy_timeout = 15000;")
            yield conn
            conn.commit()
        except Exception:
            conn.rollback()
            raise
        finally:
            conn.close()

    def init_db(self) -> None:
        with self._lock, self.connection() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS schema_migrations (
                    version INTEGER PRIMARY KEY,
                    name TEXT NOT NULL,
                    applied_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS users (
                    id TEXT PRIMARY KEY,
                    username TEXT NOT NULL UNIQUE,
                    email TEXT,
                    password_hash TEXT NOT NULL,
                    role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'moderator', 'viewer')),
                    is_active INTEGER NOT NULL DEFAULT 1,
                    created_at INTEGER NOT NULL,
                    last_login_at INTEGER
                );

                CREATE TABLE IF NOT EXISTS bots (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    bot_real_name TEXT NOT NULL DEFAULT '',
                    room_name TEXT NOT NULL DEFAULT '',
                    bot_user_id TEXT NOT NULL DEFAULT '',
                    room_owner_id TEXT NOT NULL DEFAULT '',
                    api_token TEXT NOT NULL DEFAULT '',
                    room_id TEXT NOT NULL DEFAULT '',
                    owned_room_id TEXT NOT NULL DEFAULT '',
                    invite_id TEXT NOT NULL DEFAULT '',
                    status TEXT NOT NULL DEFAULT 'stopped',
                    desired_status TEXT NOT NULL DEFAULT 'stopped',
                    last_error TEXT,
                    is_custom_code INTEGER NOT NULL DEFAULT 0,
                    custom_code TEXT NOT NULL DEFAULT '',
                    is_demo INTEGER NOT NULL DEFAULT 0,
                    owner_user_id TEXT,
                    created_at INTEGER NOT NULL,
                    updated_at INTEGER NOT NULL,
                    FOREIGN KEY (owner_user_id) REFERENCES users(id) ON DELETE SET NULL
                );

                CREATE TABLE IF NOT EXISTS bot_configs (
                    bot_id TEXT PRIMARY KEY,
                    config_json TEXT NOT NULL,
                    updated_at INTEGER NOT NULL,
                    FOREIGN KEY (bot_id) REFERENCES bots(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS bot_dms (
                    id TEXT PRIMARY KEY,
                    bot_id TEXT NOT NULL,
                    user_id TEXT NOT NULL DEFAULT 'unknown',
                    username TEXT NOT NULL DEFAULT 'لاعب',
                    sender_id TEXT,
                    sender_username TEXT,
                    conversation_id TEXT,
                    text TEXT NOT NULL,
                    direction TEXT NOT NULL DEFAULT 'in',
                    msg_type TEXT NOT NULL DEFAULT 'inbox',
                    status TEXT NOT NULL DEFAULT 'delivered',
                    timestamp INTEGER NOT NULL,
                    FOREIGN KEY (bot_id) REFERENCES bots(id) ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS idx_bot_dms_bot_ts ON bot_dms(bot_id, timestamp);

                CREATE TABLE IF NOT EXISTS bot_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    bot_id TEXT NOT NULL,
                    log_type TEXT NOT NULL DEFAULT 'info',
                    message TEXT NOT NULL,
                    sender TEXT,
                    color TEXT,
                    timestamp INTEGER NOT NULL,
                    extra_json TEXT,
                    FOREIGN KEY (bot_id) REFERENCES bots(id) ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS idx_bot_logs_bot_id ON bot_logs(bot_id, id DESC);

                CREATE TABLE IF NOT EXISTS bot_metrics (
                    bot_id TEXT PRIMARY KEY,
                    status TEXT NOT NULL DEFAULT 'stopped',
                    health TEXT NOT NULL DEFAULT 'DISCONNECTED',
                    ping_ms INTEGER NOT NULL DEFAULT 38,
                    uptime_seconds INTEGER NOT NULL DEFAULT 0,
                    reconnect_count INTEGER NOT NULL DEFAULT 0,
                    commands_processed INTEGER NOT NULL DEFAULT 0,
                    last_pong_time INTEGER NOT NULL,
                    is_outfit_mode_active INTEGER NOT NULL DEFAULT 0,
                    updated_at INTEGER NOT NULL,
                    FOREIGN KEY (bot_id) REFERENCES bots(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS bot_players (
                    bot_id TEXT NOT NULL,
                    player_key TEXT NOT NULL,
                    user_id TEXT NOT NULL DEFAULT '',
                    username TEXT NOT NULL DEFAULT '',
                    position_json TEXT,
                    updated_at INTEGER NOT NULL,
                    PRIMARY KEY (bot_id, player_key),
                    FOREIGN KEY (bot_id) REFERENCES bots(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS bot_jailed_users (
                    bot_id TEXT NOT NULL,
                    username_lower TEXT NOT NULL,
                    jail_json TEXT NOT NULL,
                    created_at INTEGER NOT NULL,
                    PRIMARY KEY (bot_id, username_lower),
                    FOREIGN KEY (bot_id) REFERENCES bots(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS bot_command_queue (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    bot_id TEXT NOT NULL,
                    command TEXT NOT NULL,
                    payload_json TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'pending',
                    created_at INTEGER NOT NULL,
                    processed_at INTEGER,
                    FOREIGN KEY (bot_id) REFERENCES bots(id) ON DELETE CASCADE
                );
                CREATE INDEX IF NOT EXISTS idx_bot_cmdq_pending ON bot_command_queue(bot_id, status, id);

                CREATE TABLE IF NOT EXISTS custom_outfits (
                    id TEXT PRIMARY KEY,
                    num INTEGER,
                    name TEXT NOT NULL,
                    raw_name TEXT NOT NULL DEFAULT '',
                    description TEXT NOT NULL DEFAULT '',
                    item_ids_json TEXT NOT NULL,
                    created_at INTEGER NOT NULL,
                    created_by TEXT NOT NULL DEFAULT 'مستخدم الموقع'
                );

                CREATE TABLE IF NOT EXISTS custom_emotes (
                    id INTEGER PRIMARY KEY,
                    emote_string_id TEXT NOT NULL,
                    url TEXT NOT NULL DEFAULT '',
                    name_ar TEXT NOT NULL DEFAULT '',
                    name_en TEXT NOT NULL DEFAULT '',
                    trigger_word TEXT,
                    category TEXT NOT NULL DEFAULT 'dance',
                    is_targeted INTEGER NOT NULL DEFAULT 0,
                    created_at INTEGER NOT NULL,
                    created_by TEXT NOT NULL DEFAULT 'لوحة التحكم'
                );

                CREATE TABLE IF NOT EXISTS custom_commands (
                    id TEXT PRIMARY KEY,
                    sort_order INTEGER NOT NULL DEFAULT 0,
                    name_ar TEXT NOT NULL,
                    category TEXT NOT NULL DEFAULT 'general',
                    description TEXT NOT NULL DEFAULT '',
                    triggers_json TEXT NOT NULL,
                    response_template TEXT NOT NULL DEFAULT '',
                    required_role_level INTEGER NOT NULL DEFAULT 1,
                    enabled INTEGER NOT NULL DEFAULT 1,
                    action_type TEXT NOT NULL DEFAULT 'custom_text',
                    updated_at INTEGER NOT NULL
                );

                CREATE TABLE IF NOT EXISTS teleport_points (
                    scope_room_id TEXT NOT NULL,
                    point_key TEXT NOT NULL,
                    x REAL NOT NULL DEFAULT 0,
                    y REAL NOT NULL DEFAULT 0,
                    z REAL NOT NULL DEFAULT 0,
                    facing TEXT NOT NULL DEFAULT 'FrontRight',
                    updated_at INTEGER NOT NULL,
                    PRIMARY KEY (scope_room_id, point_key)
                );

                CREATE TABLE IF NOT EXISTS user_aliases (
                    scope_room_id TEXT NOT NULL,
                    username_lower TEXT NOT NULL,
                    username TEXT NOT NULL,
                    alias TEXT NOT NULL,
                    set_by TEXT NOT NULL DEFAULT 'لوحة التحكم',
                    updated_at INTEGER NOT NULL,
                    PRIMARY KEY (scope_room_id, username_lower)
                );

                CREATE TABLE IF NOT EXISTS deleted_bot_ids (
                    bot_id TEXT PRIMARY KEY,
                    deleted_at INTEGER NOT NULL
                );
                """
            )
            self._run_migrations(conn)

    def _run_migrations(self, conn: sqlite3.Connection) -> None:
        applied = {
            row["version"]
            for row in conn.execute("SELECT version FROM schema_migrations").fetchall()
        }
        now = _now_ms()

        if 1 not in applied:
            seed = load_seed_defaults()

            if conn.execute("SELECT COUNT(*) FROM custom_commands").fetchone()[0] == 0:
                for idx, cmd in enumerate(seed.get("custom_commands", [])):
                    if not isinstance(cmd, dict) or not cmd.get("id"):
                        continue
                    conn.execute(
                        """
                        INSERT OR IGNORE INTO custom_commands
                        (id, sort_order, name_ar, category, description, triggers_json, response_template, required_role_level, enabled, action_type, updated_at)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            str(cmd["id"]),
                            idx,
                            str(cmd.get("nameAr") or "أمر"),
                            str(cmd.get("category") or "general"),
                            str(cmd.get("description") or ""),
                            json.dumps(cmd.get("triggers") or [], ensure_ascii=False),
                            str(cmd.get("responseTemplate") or ""),
                            int(cmd.get("requiredRoleLevel", 1)),
                            1 if cmd.get("enabled", True) else 0,
                            str(cmd.get("actionType") or "custom_text"),
                            int(cmd.get("updatedAt") or now),
                        ),
                    )

            if conn.execute("SELECT COUNT(*) FROM custom_emotes").fetchone()[0] == 0:
                for em in seed.get("custom_emotes", []):
                    if not isinstance(em, dict) or not em.get("id") or not em.get("emoteStringId"):
                        continue
                    sid = str(em["emoteStringId"]).strip()
                    if len(sid) < 3 or re.search(r"[\u0600-\u06FF]", sid):
                        continue
                    conn.execute(
                        """
                        INSERT OR IGNORE INTO custom_emotes
                        (id, emote_string_id, url, name_ar, name_en, trigger_word, category, is_targeted, created_at, created_by)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            int(em["id"]),
                            sid,
                            str(em.get("url") or f"https://high.rs/item?id={sid}&type=emote"),
                            str(em.get("nameAr") or sid),
                            str(em.get("nameEn") or sid),
                            em.get("triggerWord"),
                            str(em.get("category") or "dance"),
                            1 if em.get("isTargeted") else 0,
                            int(em.get("createdAt") or now),
                            str(em.get("createdBy") or "Seed Defaults"),
                        ),
                    )

            if conn.execute("SELECT COUNT(*) FROM custom_outfits").fetchone()[0] == 0:
                for o in seed.get("custom_outfits", []):
                    if not isinstance(o, dict) or not o.get("id"):
                        continue
                    conn.execute(
                        """
                        INSERT OR IGNORE INTO custom_outfits
                        (id, num, name, raw_name, description, item_ids_json, created_at, created_by)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            str(o["id"]),
                            int(o["num"]) if o.get("num") is not None else None,
                            str(o.get("name") or o.get("rawName") or "طقم"),
                            str(o.get("rawName") or o.get("name") or ""),
                            str(o.get("description") or ""),
                            json.dumps(o.get("itemIds") or [], ensure_ascii=False),
                            int(o.get("createdAt") or now),
                            str(o.get("createdBy") or "Seed Defaults"),
                        ),
                    )

            if conn.execute("SELECT COUNT(*) FROM teleport_points").fetchone()[0] == 0:
                for k, pt in (seed.get("teleport_points") or {}).items():
                    if isinstance(pt, dict) and ("x" in pt or "y" in pt):
                        conn.execute(
                            """
                            INSERT OR IGNORE INTO teleport_points
                            (scope_room_id, point_key, x, y, z, facing, updated_at)
                            VALUES ('__global__', ?, ?, ?, ?, ?, ?)
                            """,
                            (
                                str(k),
                                float(pt.get("x", 0)),
                                float(pt.get("y", 0)),
                                float(pt.get("z", 0)),
                                str(pt.get("facing") or "FrontRight"),
                                now,
                            ),
                        )

            if conn.execute("SELECT COUNT(*) FROM user_aliases").fetchone()[0] == 0:
                for k, val in (seed.get("user_aliases") or {}).items():
                    if isinstance(val, dict) and val.get("alias"):
                        uname = str(val.get("username") or k).strip()
                        conn.execute(
                            """
                            INSERT OR IGNORE INTO user_aliases
                            (scope_room_id, username_lower, username, alias, set_by, updated_at)
                            VALUES ('__global__', ?, ?, ?, ?, ?)
                            """,
                            (
                                uname.lower(),
                                uname,
                                str(val["alias"]).strip(),
                                str(val.get("setBy") or "Seed Defaults"),
                                int(val.get("updatedAt") or now),
                            ),
                        )

            conn.execute(
                "INSERT INTO schema_migrations (version, name, applied_at) VALUES (1, 'initial_seed_defaults', ?)",
                (now,),
            )

    # ================= USERS / AUTH =================

    def get_user_by_username(self, username: str) -> Optional[Dict[str, Any]]:
        clean = (username or "").strip()
        if not clean:
            return None
        with self.connection() as conn:
            row = conn.execute(
                "SELECT * FROM users WHERE LOWER(username) = LOWER(?)", (clean,)
            ).fetchone()
            return dict(row) if row else None

    def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        if not user_id:
            return None
        with self.connection() as conn:
            row = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
            return dict(row) if row else None

    def count_users(self) -> int:
        with self.connection() as conn:
            return int(conn.execute("SELECT COUNT(*) FROM users").fetchone()[0])

    def create_user(
        self,
        user_id: str,
        username: str,
        password_hash: str,
        role: str = "viewer",
        email: Optional[str] = None,
    ) -> Dict[str, Any]:
        now = _now_ms()
        safe_role = role if role in ("admin", "moderator", "viewer") else "viewer"
        with self._lock, self.connection() as conn:
            conn.execute(
                """
                INSERT INTO users (id, username, email, password_hash, role, is_active, created_at)
                VALUES (?, ?, ?, ?, ?, 1, ?)
                """,
                (user_id, username.strip(), email, password_hash, safe_role, now),
            )
        return self.get_user_by_id(user_id) or {}

    def update_last_login(self, user_id: str) -> None:
        with self._lock, self.connection() as conn:
            conn.execute("UPDATE users SET last_login_at = ? WHERE id = ?", (_now_ms(), user_id))

    def list_users(self) -> List[Dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute(
                "SELECT id, username, email, role, is_active, created_at, last_login_at FROM users ORDER BY created_at ASC"
            ).fetchall()
            return [dict(r) for r in rows]

    # ================= DELETED BLACKLIST =================

    def is_bot_deleted(self, bot_id: Optional[str]) -> bool:
        if not bot_id:
            return False
        clean = str(bot_id).strip().lower()
        with self.connection() as conn:
            row = conn.execute(
                "SELECT 1 FROM deleted_bot_ids WHERE bot_id = ?", (clean,)
            ).fetchone()
            return row is not None

    def mark_bot_deleted(self, bot_id: Optional[str]) -> None:
        if not bot_id or not str(bot_id).startswith("bot_"):
            return
        with self._lock, self.connection() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO deleted_bot_ids (bot_id, deleted_at) VALUES (?, ?)",
                (str(bot_id).strip().lower(), _now_ms()),
            )

    def unmark_bot_deleted(self, bot_id: Optional[str]) -> None:
        if not bot_id:
            return
        with self._lock, self.connection() as conn:
            conn.execute(
                "DELETE FROM deleted_bot_ids WHERE bot_id = ?",
                (str(bot_id).strip().lower(),),
            )

    # ================= BOTS CRUD =================

    def _row_to_bot_dict(self, row: sqlite3.Row, include_token: bool = True) -> Dict[str, Any]:
        d = {
            "id": row["id"],
            "name": row["name"],
            "botRealName": row["bot_real_name"] or row["name"],
            "roomName": row["room_name"] or "",
            "botUserId": row["bot_user_id"] or "",
            "roomOwnerId": row["room_owner_id"] or "",
            "roomId": row["room_id"] or "",
            "ownedRoomId": row["owned_room_id"] or "",
            "inviteId": row["invite_id"] or "",
            "status": row["status"] or "stopped",
            "desiredStatus": row["desired_status"] or "stopped",
            "lastError": row["last_error"],
            "createdAt": row["created_at"],
            "isCustomCode": bool(row["is_custom_code"]),
            "customCode": row["custom_code"] or "",
            "isDemo": bool(row["is_demo"]),
        }
        if include_token:
            d["apiToken"] = row["api_token"] or ""
        return d

    def list_bots(self, include_tokens: bool = True) -> List[Dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute(
                """
                SELECT b.* FROM bots b
                WHERE LOWER(b.id) NOT IN (SELECT bot_id FROM deleted_bot_ids)
                ORDER BY b.created_at ASC
                """
            ).fetchall()
            return [self._row_to_bot_dict(r, include_token=include_tokens) for r in rows]

    def get_bot(self, bot_id: str, include_token: bool = True) -> Optional[Dict[str, Any]]:
        if not bot_id or self.is_bot_deleted(bot_id):
            return None
        with self.connection() as conn:
            row = conn.execute("SELECT * FROM bots WHERE id = ?", (bot_id,)).fetchone()
            return self._row_to_bot_dict(row, include_token=include_token) if row else None

    def create_bot(self, bot_data: Dict[str, Any], owner_user_id: Optional[str] = None) -> Dict[str, Any]:
        now = _now_ms()
        bot_id = str(bot_data["id"]).strip()
        self.unmark_bot_deleted(bot_id)
        with self._lock, self.connection() as conn:
            conn.execute(
                """
                INSERT INTO bots (
                    id, name, bot_real_name, room_name, bot_user_id, room_owner_id,
                    api_token, room_id, owned_room_id, invite_id,
                    status, desired_status, last_error, is_custom_code, custom_code,
                    is_demo, owner_user_id, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    bot_id,
                    str(bot_data.get("name") or "بوت Highrise"),
                    str(bot_data.get("botRealName") or bot_data.get("name") or "بوت Highrise"),
                    str(bot_data.get("roomName") or ""),
                    str(bot_data.get("botUserId") or ""),
                    str(bot_data.get("roomOwnerId") or ""),
                    str(bot_data.get("apiToken") or ""),
                    str(bot_data.get("roomId") or ""),
                    str(bot_data.get("ownedRoomId") or ""),
                    str(bot_data.get("inviteId") or ""),
                    str(bot_data.get("status") or "stopped"),
                    str(bot_data.get("desiredStatus") or "stopped"),
                    bot_data.get("lastError"),
                    1 if bot_data.get("isCustomCode") else 0,
                    str(bot_data.get("customCode") or ""),
                    1 if bot_data.get("isDemo") else 0,
                    owner_user_id,
                    int(bot_data.get("createdAt") or now),
                    now,
                ),
            )
            default_cfg = self.get_bot_config(bot_id)
            conn.execute(
                "INSERT OR IGNORE INTO bot_configs (bot_id, config_json, updated_at) VALUES (?, ?, ?)",
                (bot_id, json.dumps(default_cfg, ensure_ascii=False), now),
            )
        return self.get_bot(bot_id) or {}

    def update_bot(self, bot_id: str, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        existing = self.get_bot(bot_id)
        if not existing:
            return None
        field_map = {
            "name": "name",
            "botRealName": "bot_real_name",
            "roomName": "room_name",
            "botUserId": "bot_user_id",
            "roomOwnerId": "room_owner_id",
            "apiToken": "api_token",
            "roomId": "room_id",
            "ownedRoomId": "owned_room_id",
            "inviteId": "invite_id",
            "status": "status",
            "desiredStatus": "desired_status",
            "lastError": "last_error",
            "isCustomCode": "is_custom_code",
            "customCode": "custom_code",
        }
        set_clauses = ["updated_at = ?"]
        params: List[Any] = [_now_ms()]
        for key, col in field_map.items():
            if key in updates and updates[key] is not None:
                val = updates[key]
                if key == "isCustomCode":
                    val = 1 if val else 0
                set_clauses.append(f"{col} = ?")
                params.append(val)
            elif key == "lastError" and key in updates and updates[key] is None:
                set_clauses.append("last_error = NULL")

        params.append(bot_id)
        with self._lock, self.connection() as conn:
            conn.execute(
                f"UPDATE bots SET {', '.join(set_clauses)} WHERE id = ?",
                tuple(params),
            )
        return self.get_bot(bot_id)

    def set_bot_status(
        self,
        bot_id: str,
        status: str,
        desired_status: Optional[str] = None,
        last_error: Optional[str] = None,
        clear_error: bool = False,
    ) -> Optional[Dict[str, Any]]:
        payload: Dict[str, Any] = {"status": status}
        if desired_status is not None:
            payload["desiredStatus"] = desired_status
        if clear_error:
            payload["lastError"] = None
        elif last_error is not None:
            payload["lastError"] = last_error
        return self.update_bot(bot_id, payload)

    def delete_bot_permanently(self, bot_id: str) -> Optional[Dict[str, Any]]:
        existing = self.get_bot(bot_id)
        with self._lock, self.connection() as conn:
            conn.execute("DELETE FROM bots WHERE id = ?", (bot_id,))
            if str(bot_id).startswith("bot_"):
                conn.execute(
                    "INSERT OR REPLACE INTO deleted_bot_ids (bot_id, deleted_at) VALUES (?, ?)",
                    (str(bot_id).strip().lower(), _now_ms()),
                )
        return existing

    # ================= BOT CONFIGS =================

    def get_bot_config(self, bot_id: str) -> Dict[str, Any]:
        default_cfg = build_default_bot_config()
        global_custom = self.get_custom_emotes()
        with self.connection() as conn:
            bot_row = conn.execute("SELECT room_id, owned_room_id FROM bots WHERE id = ?", (bot_id,)).fetchone()
            effective_room = (bot_row["owned_room_id"] or bot_row["room_id"]) if bot_row else None
            cfg_row = conn.execute("SELECT config_json FROM bot_configs WHERE bot_id = ?", (bot_id,)).fetchone()

        if cfg_row:
            try:
                loaded = json.loads(cfg_row["config_json"])
                if isinstance(loaded, dict):
                    merged = {**default_cfg, **loaded}
                else:
                    merged = default_cfg
            except Exception:
                merged = default_cfg
        else:
            merged = default_cfg

        if global_custom:
            merged["customEmotes"] = global_custom

        effective_room = merged.get("roomId") or effective_room
        stored_tp = self.get_teleport_points(effective_room)
        tp = merged.get("teleportPoints") if isinstance(merged.get("teleportPoints"), dict) else {}
        for k, v in stored_tp.items():
            if isinstance(v, dict) and ("x" in v or "y" in v):
                cur = tp.get(k)
                if not isinstance(cur, dict) or ("x" not in cur):
                    tp[k] = v
        merged["teleportPoints"] = tp

        stored_aliases = self.get_user_aliases(effective_room)
        cur_aliases = merged.get("userAliases") if isinstance(merged.get("userAliases"), dict) else {}
        merged["userAliases"] = {**stored_aliases, **cur_aliases}
        return merged

    def save_bot_config(self, bot_id: str, updated_config: Dict[str, Any]) -> Dict[str, Any]:
        prev_config = self.get_bot_config(bot_id)
        bot = self.get_bot(bot_id)
        effective_room = (updated_config.get("roomId") or prev_config.get("roomId") or (bot["roomId"] if bot else None))

        global_emotes = self.get_custom_emotes()
        merged_emotes_map: Dict[int, Dict[str, Any]] = {int(e["id"]): e for e in global_emotes if e.get("id")}
        if isinstance(updated_config.get("customEmotes"), list):
            for em in updated_config["customEmotes"]:
                if isinstance(em, dict) and em.get("emoteStringId") and em.get("id"):
                    eid = int(em["id"])
                    if eid in merged_emotes_map:
                        merged_emotes_map[eid] = {**merged_emotes_map[eid], **em}
                    else:
                        merged_emotes_map[eid] = em
        merged_emotes = sorted(merged_emotes_map.values(), key=lambda x: int(x["id"]))
        if merged_emotes:
            self.sync_custom_emotes(merged_emotes)
            updated_config["customEmotes"] = merged_emotes
        else:
            updated_config["customEmotes"] = global_emotes

        global_tp = self.get_teleport_points(effective_room)
        merged_tp: Dict[str, Any] = {}
        for src in (global_tp, prev_config.get("teleportPoints") or {}, updated_config.get("teleportPoints") or {}):
            if isinstance(src, dict):
                for k, v in src.items():
                    if isinstance(v, dict) and ("x" in v or "y" in v):
                        merged_tp[k] = v
        updated_config["teleportPoints"] = merged_tp

        stored_aliases = self.get_user_aliases(effective_room)
        merged_aliases = {
            **(stored_aliases if isinstance(stored_aliases, dict) else {}),
            **(prev_config.get("userAliases") if isinstance(prev_config.get("userAliases"), dict) else {}),
            **(updated_config.get("userAliases") if isinstance(updated_config.get("userAliases"), dict) else {}),
        }
        updated_config["userAliases"] = merged_aliases

        for preserve_key in ("danceZones", "saved_position", "bot_position", "botHome"):
            if prev_config.get(preserve_key) and not updated_config.get(preserve_key):
                updated_config[preserve_key] = prev_config[preserve_key]

        self.save_teleport_points(updated_config["teleportPoints"], effective_room)
        self.save_user_aliases(updated_config["userAliases"], effective_room)

        now = _now_ms()
        with self._lock, self.connection() as conn:
            bot_exists = conn.execute("SELECT 1 FROM bots WHERE id = ?", (bot_id,)).fetchone()
            if bot_exists:
                conn.execute(
                    """
                    INSERT INTO bot_configs (bot_id, config_json, updated_at)
                    VALUES (?, ?, ?)
                    ON CONFLICT(bot_id) DO UPDATE SET config_json = excluded.config_json, updated_at = excluded.updated_at
                    """,
                    (bot_id, json.dumps(updated_config, ensure_ascii=False), now),
                )
        return updated_config

    # ================= LOGS =================

    def add_bot_log(self, bot_id: str, entry: Dict[str, Any]) -> Dict[str, Any]:
        ts = int(entry.get("timestamp") or _now_ms())
        log_entry = {
            "id": entry.get("id") or f"log_{ts}_{os.urandom(3).hex()}",
            "type": str(entry.get("type") or "info"),
            "message": str(entry.get("message") or ""),
            "sender": entry.get("sender"),
            "color": entry.get("color"),
            "timestamp": ts,
        }
        with self._lock, self.connection() as conn:
            bot_exists = conn.execute("SELECT 1 FROM bots WHERE id = ?", (bot_id,)).fetchone()
            if not bot_exists:
                return log_entry
            conn.execute(
                """
                INSERT INTO bot_logs (bot_id, log_type, message, sender, color, timestamp, extra_json)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    bot_id,
                    log_entry["type"],
                    log_entry["message"],
                    log_entry["sender"],
                    log_entry["color"],
                    ts,
                    json.dumps({"client_id": log_entry["id"]}, ensure_ascii=False),
                ),
            )
            conn.execute(
                """
                DELETE FROM bot_logs
                WHERE bot_id = ? AND id NOT IN (
                    SELECT id FROM bot_logs WHERE bot_id = ? ORDER BY id DESC LIMIT 200
                )
                """,
                (bot_id, bot_id),
            )
        return log_entry

    def get_bot_logs(self, bot_id: str, limit: int = 200) -> List[Dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute(
                "SELECT * FROM bot_logs WHERE bot_id = ? ORDER BY id DESC LIMIT ?",
                (bot_id, limit),
            ).fetchall()
        logs = []
        for r in reversed(rows):
            logs.append({
                "id": f"db_{r['id']}",
                "type": r["log_type"],
                "message": r["message"],
                "sender": r["sender"],
                "color": r["color"],
                "timestamp": r["timestamp"],
            })
        return logs

    # ================= METRICS & PLAYERS =================

    def upsert_bot_metrics(self, bot_id: str, metrics: Dict[str, Any]) -> None:
        now = _now_ms()
        with self._lock, self.connection() as conn:
            if not conn.execute("SELECT 1 FROM bots WHERE id = ?", (bot_id,)).fetchone():
                return
            conn.execute(
                """
                INSERT INTO bot_metrics (
                    bot_id, status, health, ping_ms, uptime_seconds, reconnect_count,
                    commands_processed, last_pong_time, is_outfit_mode_active, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(bot_id) DO UPDATE SET
                    status = excluded.status,
                    health = excluded.health,
                    ping_ms = excluded.ping_ms,
                    uptime_seconds = excluded.uptime_seconds,
                    reconnect_count = excluded.reconnect_count,
                    commands_processed = excluded.commands_processed,
                    last_pong_time = excluded.last_pong_time,
                    is_outfit_mode_active = excluded.is_outfit_mode_active,
                    updated_at = excluded.updated_at
                """,
                (
                    bot_id,
                    str(metrics.get("status") or "stopped"),
                    str(metrics.get("health") or "DISCONNECTED"),
                    int(metrics.get("pingMs", 38)),
                    int(metrics.get("uptimeSeconds", 0)),
                    int(metrics.get("reconnectCount", 0)),
                    int(metrics.get("commandsProcessed", 0)),
                    int(metrics.get("lastPongTime") or now),
                    1 if metrics.get("isOutfitModeActive") else 0,
                    now,
                ),
            )

    def get_bot_metrics(self, bot_id: str, is_running: bool = False) -> Dict[str, Any]:
        with self.connection() as conn:
            row = conn.execute("SELECT * FROM bot_metrics WHERE bot_id = ?", (bot_id,)).fetchone()
        if row:
            return {
                "botId": bot_id,
                "status": row["status"],
                "health": row["health"],
                "pingMs": row["ping_ms"],
                "uptimeSeconds": row["uptime_seconds"],
                "reconnectCount": row["reconnect_count"],
                "commandsProcessed": row["commands_processed"],
                "lastPongTime": row["last_pong_time"],
                "isOutfitModeActive": bool(row["is_outfit_mode_active"]),
            }
        return {
            "botId": bot_id,
            "status": "running" if is_running else "stopped",
            "health": "HEALTHY" if is_running else "DISCONNECTED",
            "pingMs": 38,
            "uptimeSeconds": 0,
            "reconnectCount": 0,
            "commandsProcessed": 0,
            "lastPongTime": _now_ms(),
            "isOutfitModeActive": False,
        }

    def replace_room_players(self, bot_id: str, players: List[Dict[str, Any]]) -> None:
        now = _now_ms()
        with self._lock, self.connection() as conn:
            if not conn.execute("SELECT 1 FROM bots WHERE id = ?", (bot_id,)).fetchone():
                return
            conn.execute("DELETE FROM bot_players WHERE bot_id = ?", (bot_id,))
            for p in players:
                if not isinstance(p, dict):
                    continue
                uname = str(p.get("username") or "").strip()
                uid = str(p.get("id") or p.get("userId") or "").strip()
                pkey = (uname or uid).lower()
                if not pkey:
                    continue
                conn.execute(
                    """
                    INSERT OR REPLACE INTO bot_players (bot_id, player_key, user_id, username, position_json, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        bot_id,
                        pkey,
                        uid,
                        uname,
                        json.dumps(p.get("position"), ensure_ascii=False) if p.get("position") is not None else None,
                        now,
                    ),
                )

    def get_room_players(self, bot_id: str) -> List[Dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute("SELECT * FROM bot_players WHERE bot_id = ?", (bot_id,)).fetchall()
        out = []
        for r in rows:
            item: Dict[str, Any] = {"id": r["user_id"], "username": r["username"]}
            if r["position_json"]:
                try:
                    item["position"] = json.loads(r["position_json"])
                except Exception:
                    pass
            out.append(item)
        return out

    # ================= JAILED USERS =================

    def get_jailed_users(self, bot_id: str) -> Dict[str, Any]:
        with self.connection() as conn:
            rows = conn.execute("SELECT username_lower, jail_json FROM bot_jailed_users WHERE bot_id = ?", (bot_id,)).fetchall()
        result: Dict[str, Any] = {}
        for r in rows:
            try:
                result[r["username_lower"]] = json.loads(r["jail_json"])
            except Exception:
                pass
        return result

    def set_jailed_user(self, bot_id: str, username: str, jail_data: Dict[str, Any]) -> None:
        key = username.strip().lstrip("@").lower()
        if not key:
            return
        with self._lock, self.connection() as conn:
            if not conn.execute("SELECT 1 FROM bots WHERE id = ?", (bot_id,)).fetchone():
                return
            conn.execute(
                """
                INSERT OR REPLACE INTO bot_jailed_users (bot_id, username_lower, jail_json, created_at)
                VALUES (?, ?, ?, ?)
                """,
                (bot_id, key, json.dumps(jail_data, ensure_ascii=False), _now_ms()),
            )

    def remove_jailed_user(self, bot_id: str, username: str) -> None:
        key = username.strip().lstrip("@").lower()
        with self._lock, self.connection() as conn:
            conn.execute(
                "DELETE FROM bot_jailed_users WHERE bot_id = ? AND username_lower = ?",
                (bot_id, key),
            )

    # ================= DMs / PRIVATE MESSAGES =================

    def add_bot_dm(self, bot_id: str, msg: Dict[str, Any]) -> Dict[str, Any]:
        ts = int(msg.get("timestamp") or _now_ms())
        dm_id = str(msg.get("id") or f"dm_{ts}_{os.urandom(3).hex()}")
        uname = str(msg.get("username") or "لاعب").strip().lstrip("@") or "لاعب"
        uid = str(msg.get("userId") or "unknown").strip() or "unknown"
        new_msg = {
            "id": dm_id,
            "botId": bot_id,
            "userId": uid,
            "username": uname,
            "senderId": msg.get("senderId") or uid,
            "senderUsername": msg.get("senderUsername") or uname,
            "conversationId": msg.get("conversationId"),
            "text": str(msg.get("text") or "").strip(),
            "direction": str(msg.get("direction") or "in"),
            "type": str(msg.get("type") or "inbox"),
            "timestamp": ts,
            "status": str(msg.get("status") or "delivered"),
        }
        with self._lock, self.connection() as conn:
            if not conn.execute("SELECT 1 FROM bots WHERE id = ?", (bot_id,)).fetchone():
                return new_msg
            conn.execute(
                """
                INSERT OR IGNORE INTO bot_dms (
                    id, bot_id, user_id, username, sender_id, sender_username,
                    conversation_id, text, direction, msg_type, status, timestamp
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    new_msg["id"],
                    bot_id,
                    new_msg["userId"],
                    new_msg["username"],
                    new_msg["senderId"],
                    new_msg["senderUsername"],
                    new_msg["conversationId"],
                    new_msg["text"],
                    new_msg["direction"],
                    new_msg["type"],
                    new_msg["status"],
                    ts,
                ),
            )
            conn.execute(
                """
                DELETE FROM bot_dms WHERE bot_id = ? AND id NOT IN (
                    SELECT id FROM bot_dms WHERE bot_id = ? ORDER BY timestamp DESC LIMIT 1000
                )
                """,
                (bot_id, bot_id),
            )
        return new_msg

    def get_bot_dms(self, bot_id: str) -> List[Dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute(
                "SELECT * FROM bot_dms WHERE bot_id = ? ORDER BY timestamp ASC",
                (bot_id,),
            ).fetchall()
        return [
            {
                "id": r["id"],
                "botId": r["bot_id"],
                "userId": r["user_id"],
                "username": r["username"],
                "senderId": r["sender_id"],
                "senderUsername": r["sender_username"],
                "conversationId": r["conversation_id"],
                "text": r["text"],
                "direction": r["direction"],
                "type": r["msg_type"],
                "timestamp": r["timestamp"],
                "status": r["status"],
            }
            for r in rows
        ]

    def get_formatted_conversations(self, bot_id: str) -> List[Dict[str, Any]]:
        all_msgs = self.get_bot_dms(bot_id)
        room_players = self.get_room_players(bot_id)
        conv_map: Dict[str, Dict[str, Any]] = {}
        for m in all_msgs:
            key = str(m["userId"]) if (m.get("userId") and m["userId"] != "unknown") else str(m.get("username") or "unknown").lower()
            if key not in conv_map:
                in_room = any(
                    (m.get("userId") and str(p.get("id")) == str(m["userId"]))
                    or (m.get("username") and p.get("username") and str(p["username"]).lower() == str(m["username"]).lower())
                    for p in room_players
                )
                conv_map[key] = {
                    "userId": m["userId"],
                    "username": m["username"],
                    "conversationId": m.get("conversationId"),
                    "lastMessage": m["text"],
                    "lastTimestamp": m["timestamp"],
                    "lastDirection": m["direction"],
                    "unreadCount": 0,
                    "messages": [],
                    "inRoom": in_room,
                }
            conv = conv_map[key]
            conv["messages"].append(m)
            if m["timestamp"] >= conv["lastTimestamp"]:
                conv["lastMessage"] = m["text"]
                conv["lastTimestamp"] = m["timestamp"]
                conv["lastDirection"] = m["direction"]
                if m.get("username") and m["username"] != "لاعب":
                    conv["username"] = m["username"]
                if m.get("conversationId"):
                    conv["conversationId"] = m["conversationId"]
        return sorted(conv_map.values(), key=lambda c: c["lastTimestamp"], reverse=True)

    def delete_bot_dm_user(self, bot_id: str, user_id_or_name: str) -> List[Dict[str, Any]]:
        clean = str(user_id_or_name).strip()
        with self._lock, self.connection() as conn:
            conn.execute(
                "DELETE FROM bot_dms WHERE bot_id = ? AND (user_id = ? OR LOWER(username) = LOWER(?))",
                (bot_id, clean, clean),
            )
        return self.get_formatted_conversations(bot_id)

    def clear_bot_dms(self, bot_id: str) -> None:
        with self._lock, self.connection() as conn:
            conn.execute("DELETE FROM bot_dms WHERE bot_id = ?", (bot_id,))

    # ================= BOT COMMAND QUEUE (WSGI / IPC) =================

    def enqueue_command(self, bot_id: str, command: str, payload: Any) -> int:
        with self._lock, self.connection() as conn:
            if not conn.execute("SELECT 1 FROM bots WHERE id = ?", (bot_id,)).fetchone():
                return 0
            cur = conn.execute(
                """
                INSERT INTO bot_command_queue (bot_id, command, payload_json, status, created_at)
                VALUES (?, ?, ?, 'pending', ?)
                """,
                (bot_id, str(command), json.dumps(payload or {}, ensure_ascii=False), _now_ms()),
            )
            return int(cur.lastrowid)

    def claim_pending_commands(self, bot_id: str) -> List[Dict[str, Any]]:
        with self._lock, self.connection() as conn:
            rows = conn.execute(
                "SELECT * FROM bot_command_queue WHERE bot_id = ? AND status = 'pending' ORDER BY id ASC",
                (bot_id,),
            ).fetchall()
            if not rows:
                return []
            ids = [r["id"] for r in rows]
            placeholders = ",".join("?" for _ in ids)
            conn.execute(
                f"UPDATE bot_command_queue SET status = 'done', processed_at = ? WHERE id IN ({placeholders})",
                tuple([_now_ms()] + ids),
            )
        out = []
        for r in rows:
            try:
                p = json.loads(r["payload_json"])
            except Exception:
                p = {}
            out.append({"id": r["id"], "command": r["command"], "payload": p})
        return out

    # ================= CUSTOM COMMANDS =================

    def get_custom_commands(self) -> List[Dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute("SELECT * FROM custom_commands ORDER BY sort_order ASC, updated_at ASC").fetchall()
        out = []
        for r in rows:
            try:
                triggers = json.loads(r["triggers_json"])
            except Exception:
                triggers = []
            out.append({
                "id": r["id"],
                "nameAr": r["name_ar"],
                "category": r["category"],
                "description": r["description"],
                "triggers": triggers,
                "responseTemplate": r["response_template"],
                "requiredRoleLevel": r["required_role_level"],
                "enabled": bool(r["enabled"]),
                "actionType": r["action_type"],
                "updatedAt": r["updated_at"],
            })
        return out

    def save_custom_command(self, cmd: Dict[str, Any]) -> List[Dict[str, Any]]:
        now = _now_ms()
        cmd_id = str(cmd.get("id") or f"cmd_{now}")
        triggers = cmd.get("triggers")
        if not isinstance(triggers, list):
            t = str(cmd.get("trigger") or "امر").strip()
            triggers = [t] if t else []
        else:
            triggers = [str(t).strip() for t in triggers if str(t).strip()]

        with self._lock, self.connection() as conn:
            existing = conn.execute("SELECT sort_order FROM custom_commands WHERE id = ?", (cmd_id,)).fetchone()
            if existing:
                sort_order = int(existing["sort_order"])
            else:
                max_order = conn.execute("SELECT COALESCE(MAX(sort_order), -1) FROM custom_commands").fetchone()[0]
                sort_order = int(max_order) + 1

            conn.execute(
                """
                INSERT INTO custom_commands (
                    id, sort_order, name_ar, category, description, triggers_json,
                    response_template, required_role_level, enabled, action_type, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    name_ar = excluded.name_ar,
                    category = excluded.category,
                    description = excluded.description,
                    triggers_json = excluded.triggers_json,
                    response_template = excluded.response_template,
                    required_role_level = excluded.required_role_level,
                    enabled = excluded.enabled,
                    action_type = excluded.action_type,
                    updated_at = excluded.updated_at
                """,
                (
                    cmd_id,
                    sort_order,
                    str(cmd.get("nameAr") or "أمر مخصص"),
                    str(cmd.get("category") or "general"),
                    str(cmd.get("description") or ""),
                    json.dumps(triggers, ensure_ascii=False),
                    str(cmd.get("responseTemplate") or ""),
                    int(cmd.get("requiredRoleLevel", 1)) if isinstance(cmd.get("requiredRoleLevel"), (int, float)) else 1,
                    1 if cmd.get("enabled", True) is not False else 0,
                    str(cmd.get("actionType") or "custom_text"),
                    now,
                ),
            )
        return self.get_custom_commands()

    def save_all_custom_commands(self, cmd_list: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        now = _now_ms()
        with self._lock, self.connection() as conn:
            conn.execute("DELETE FROM custom_commands")
            for idx, cmd in enumerate(cmd_list):
                if not isinstance(cmd, dict):
                    continue
                cmd_id = str(cmd.get("id") or f"cmd_{now}_{idx}")
                triggers = cmd.get("triggers") if isinstance(cmd.get("triggers"), list) else []
                conn.execute(
                    """
                    INSERT OR REPLACE INTO custom_commands (
                        id, sort_order, name_ar, category, description, triggers_json,
                        response_template, required_role_level, enabled, action_type, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        cmd_id,
                        idx,
                        str(cmd.get("nameAr") or "أمر مخصص"),
                        str(cmd.get("category") or "general"),
                        str(cmd.get("description") or ""),
                        json.dumps(triggers, ensure_ascii=False),
                        str(cmd.get("responseTemplate") or ""),
                        int(cmd.get("requiredRoleLevel", 1)) if isinstance(cmd.get("requiredRoleLevel"), (int, float)) else 1,
                        1 if cmd.get("enabled", True) is not False else 0,
                        str(cmd.get("actionType") or "custom_text"),
                        int(cmd.get("updatedAt") or now),
                    ),
                )
        return self.get_custom_commands()

    def delete_custom_command(self, cmd_id: str) -> List[Dict[str, Any]]:
        with self._lock, self.connection() as conn:
            conn.execute("DELETE FROM custom_commands WHERE id = ?", (cmd_id,))
        return self.get_custom_commands()

    def reset_custom_commands(self) -> List[Dict[str, Any]]:
        seed_cmds = load_seed_defaults().get("custom_commands", [])
        return self.save_all_custom_commands(seed_cmds)

    # ================= CUSTOM EMOTES =================

    def get_custom_emotes(self) -> List[Dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute("SELECT * FROM custom_emotes ORDER BY id ASC").fetchall()
        out = []
        for r in rows:
            sid = str(r["emote_string_id"] or "").strip()
            if len(sid) < 3 or re.search(r"[\u0600-\u06FF]", sid):
                continue
            item: Dict[str, Any] = {
                "id": int(r["id"]),
                "emoteStringId": sid,
                "url": r["url"] or f"https://high.rs/item?id={sid}&type=emote",
                "nameAr": r["name_ar"],
                "nameEn": r["name_en"] or sid,
                "category": r["category"] or "dance",
                "isTargeted": bool(r["is_targeted"]),
                "createdAt": r["created_at"],
                "createdBy": r["created_by"],
            }
            if r["trigger_word"]:
                item["triggerWord"] = r["trigger_word"]
            out.append(item)
        return out

    def save_custom_emote(self, emote_obj: Dict[str, Any]) -> List[Dict[str, Any]]:
        clean_sid = str(emote_obj.get("emoteStringId") or "").strip()
        if not clean_sid:
            raise ValueError("معرّف الرقصة مطلوب")
        raw_id = emote_obj.get("id")
        assigned_id = int(raw_id) if (raw_id is not None and str(raw_id).strip() != "") else None
        if assigned_id is not None and assigned_id <= 0:
            raise ValueError("رقم (0) مخصص لإيقاف الرقص ولا يمكن تعيينه كرقصة!")

        current = self.get_custom_emotes()
        used_ids = {int(x["id"]) for x in current}
        if not assigned_id:
            nxt = 1
            while nxt in used_ids:
                nxt += 1
            assigned_id = nxt

        trigger_word = str(emote_obj.get("triggerWord") or "").strip() or None
        now = _now_ms()
        with self._lock, self.connection() as conn:
            if trigger_word:
                conn.execute(
                    "DELETE FROM custom_emotes WHERE LOWER(trigger_word) = LOWER(?) AND id != ?",
                    (trigger_word, assigned_id),
                )
            conn.execute(
                """
                INSERT OR REPLACE INTO custom_emotes (
                    id, emote_string_id, url, name_ar, name_en, trigger_word,
                    category, is_targeted, created_at, created_by
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    assigned_id,
                    clean_sid,
                    str(emote_obj.get("url") or f"https://high.rs/item?id={clean_sid}&type=emote"),
                    str(emote_obj.get("nameAr") or f"رقصة #{assigned_id} ({clean_sid}) 💃"),
                    str(emote_obj.get("nameEn") or clean_sid),
                    trigger_word,
                    str(emote_obj.get("category") or "dance"),
                    1 if emote_obj.get("isTargeted") else 0,
                    int(emote_obj.get("createdAt") or now),
                    str(emote_obj.get("createdBy") or "لوحة التحكم والموقع"),
                ),
            )
        return self.get_custom_emotes()

    def sync_custom_emotes(self, emotes_list: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        now = _now_ms()
        with self._lock, self.connection() as conn:
            conn.execute("DELETE FROM custom_emotes")
            for idx, e in enumerate(emotes_list, start=1):
                if not isinstance(e, dict) or not e.get("emoteStringId"):
                    continue
                sid = str(e["emoteStringId"]).strip()
                eid = int(e.get("id") or idx)
                conn.execute(
                    """
                    INSERT OR REPLACE INTO custom_emotes (
                        id, emote_string_id, url, name_ar, name_en, trigger_word,
                        category, is_targeted, created_at, created_by
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        eid,
                        sid,
                        str(e.get("url") or f"https://high.rs/item?id={sid}&type=emote"),
                        str(e.get("nameAr") or sid),
                        str(e.get("nameEn") or sid),
                        str(e.get("triggerWord")).strip() if e.get("triggerWord") else None,
                        str(e.get("category") or "dance"),
                        1 if e.get("isTargeted") else 0,
                        int(e.get("createdAt") or now),
                        str(e.get("createdBy") or "لوحة التحكم"),
                    ),
                )
        return self.get_custom_emotes()

    def delete_custom_emote(self, emote_id: int) -> List[Dict[str, Any]]:
        with self._lock, self.connection() as conn:
            conn.execute("DELETE FROM custom_emotes WHERE id = ?", (int(emote_id),))
        return self.get_custom_emotes()

    # ================= CUSTOM OUTFITS =================

    def get_custom_outfits(self) -> List[Dict[str, Any]]:
        with self.connection() as conn:
            rows = conn.execute("SELECT * FROM custom_outfits ORDER BY created_at ASC").fetchall()
        out = []
        for r in rows:
            try:
                items = json.loads(r["item_ids_json"])
            except Exception:
                items = []
            out.append({
                "id": r["id"],
                "num": r["num"],
                "name": r["name"],
                "rawName": r["raw_name"],
                "description": r["description"],
                "itemIds": items,
                "createdAt": r["created_at"],
                "createdBy": r["created_by"],
            })
        return out

    def save_custom_outfit(self, outfit_obj: Dict[str, Any]) -> Dict[str, Any]:
        now = _now_ms()
        oid = str(outfit_obj.get("id") or f"custom_{now}_{int(time.time() * 1000) % 1000}")
        num = int(outfit_obj["num"]) if outfit_obj.get("num") is not None and str(outfit_obj.get("num")).strip() != "" else None
        raw_name = str(outfit_obj.get("rawName") or outfit_obj.get("name") or "طقم مخصص")
        display_name = str(outfit_obj.get("name") or (f"{num}:{raw_name}" if num is not None else raw_name))
        with self._lock, self.connection() as conn:
            if num is not None:
                existing = conn.execute("SELECT id FROM custom_outfits WHERE num = ?", (num,)).fetchone()
                if existing:
                    oid = str(existing["id"])
            conn.execute(
                """
                INSERT OR REPLACE INTO custom_outfits (
                    id, num, name, raw_name, description, item_ids_json, created_at, created_by
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    oid,
                    num,
                    display_name,
                    raw_name,
                    str(outfit_obj.get("description") or "طقم مخصص تم حفظه عبر الموقع"),
                    json.dumps(outfit_obj.get("itemIds") or [], ensure_ascii=False),
                    int(outfit_obj.get("createdAt") or now),
                    str(outfit_obj.get("createdBy") or "مستخدم الموقع"),
                ),
            )
        return {
            "id": oid,
            "num": num,
            "name": display_name,
            "rawName": raw_name,
            "description": str(outfit_obj.get("description") or "طقم مخصص تم حفظه عبر الموقع"),
            "itemIds": outfit_obj.get("itemIds") or [],
            "createdAt": int(outfit_obj.get("createdAt") or now),
            "createdBy": str(outfit_obj.get("createdBy") or "مستخدم الموقع"),
        }

    def replace_all_custom_outfits(self, outfits: List[Dict[str, Any]]) -> None:
        with self._lock, self.connection() as conn:
            conn.execute("DELETE FROM custom_outfits")
        for o in outfits:
            if isinstance(o, dict) and o.get("name"):
                self.save_custom_outfit(o)

    def delete_custom_outfit(self, outfit_id: str) -> None:
        with self._lock, self.connection() as conn:
            conn.execute("DELETE FROM custom_outfits WHERE id = ?", (outfit_id,))

    # ================= TELEPORT POINTS & ALIASES =================

    def get_teleport_points(self, room_id: Optional[str] = None) -> Dict[str, Any]:
        scope = str(room_id).strip() if room_id else "__global__"
        with self.connection() as conn:
            rows = []
            if scope != "__global__":
                rows = conn.execute("SELECT * FROM teleport_points WHERE scope_room_id = ?", (scope,)).fetchall()
            if not rows:
                rows = conn.execute("SELECT * FROM teleport_points WHERE scope_room_id = '__global__'").fetchall()
        return {
            r["point_key"]: {"x": r["x"], "y": r["y"], "z": r["z"], "facing": r["facing"]}
            for r in rows
        }

    def save_teleport_points(
        self,
        points: Dict[str, Any],
        room_id: Optional[str] = None,
        delete_key: Optional[str] = None,
    ) -> None:
        now = _now_ms()
        scopes = ["__global__"] + ([str(room_id).strip()] if room_id and str(room_id).strip() else [])
        with self._lock, self.connection() as conn:
            for sc in scopes:
                if delete_key:
                    conn.execute(
                        "DELETE FROM teleport_points WHERE scope_room_id = ? AND point_key = ?",
                        (sc, str(delete_key)),
                    )
                if isinstance(points, dict):
                    for k, val in points.items():
                        if isinstance(val, dict) and ("x" in val or "y" in val):
                            conn.execute(
                                """
                                INSERT OR REPLACE INTO teleport_points (scope_room_id, point_key, x, y, z, facing, updated_at)
                                VALUES (?, ?, ?, ?, ?, ?, ?)
                                """,
                                (
                                    sc,
                                    str(k),
                                    float(val.get("x", 0)),
                                    float(val.get("y", 0)),
                                    float(val.get("z", 0)),
                                    str(val.get("facing") or "FrontRight"),
                                    now,
                                ),
                            )

    def delete_teleport_point(self, key: str, room_id: Optional[str] = None) -> None:
        self.save_teleport_points({}, room_id=room_id, delete_key=key)

    def get_user_aliases(self, room_id: Optional[str] = None) -> Dict[str, Any]:
        scope = str(room_id).strip() if room_id else "__global__"
        with self.connection() as conn:
            rows = []
            if scope != "__global__":
                rows = conn.execute("SELECT * FROM user_aliases WHERE scope_room_id = ?", (scope,)).fetchall()
            if not rows:
                rows = conn.execute("SELECT * FROM user_aliases WHERE scope_room_id = '__global__'").fetchall()
        return {
            r["username_lower"]: {
                "username": r["username"],
                "alias": r["alias"],
                "setBy": r["set_by"],
                "updatedAt": r["updated_at"],
            }
            for r in rows
        }

    def save_user_aliases(
        self,
        aliases: Dict[str, Any],
        room_id: Optional[str] = None,
        delete_key: Optional[str] = None,
    ) -> None:
        now = _now_ms()
        scopes = ["__global__"] + ([str(room_id).strip()] if room_id and str(room_id).strip() else [])
        with self._lock, self.connection() as conn:
            for sc in scopes:
                if delete_key:
                    conn.execute(
                        "DELETE FROM user_aliases WHERE scope_room_id = ? AND username_lower = ?",
                        (sc, str(delete_key).strip().lower()),
                    )
                if isinstance(aliases, dict):
                    for k, val in aliases.items():
                        if isinstance(val, dict) and val.get("alias"):
                            clean_user = str(val.get("username") or k).strip()
                            conn.execute(
                                """
                                INSERT OR REPLACE INTO user_aliases (scope_room_id, username_lower, username, alias, set_by, updated_at)
                                VALUES (?, ?, ?, ?, ?, ?)
                                """,
                                (
                                    sc,
                                    str(k).strip().lower(),
                                    clean_user,
                                    str(val["alias"]).strip(),
                                    str(val.get("setBy") or "لوحة التحكم"),
                                    int(val.get("updatedAt") or now),
                                ),
                            )

    def delete_user_alias(self, username: str, room_id: Optional[str] = None) -> None:
        clean_key = re.sub(r"[@()\[\]]", "", str(username)).strip().lower()
        self.save_user_aliases({}, room_id=room_id, delete_key=clean_key)

    # ================= BACKUP EXPORT / IMPORT =================

    def export_backup(self) -> Dict[str, Any]:
        bots = self.list_bots(include_tokens=True)
        configs = {b["id"]: self.get_bot_config(b["id"]) for b in bots}
        return {
            "version": 2,
            "appName": "Highrise Multi-Bot System",
            "exportedAt": _now_ms(),
            "botsCount": len(bots),
            "bots": bots,
            "configs": configs,
            "customOutfits": self.get_custom_outfits(),
            "customEmotes": self.get_custom_emotes(),
            "customCommands": self.get_custom_commands(),
        }

    def import_backup(self, payload: Dict[str, Any]) -> int:
        bots = payload.get("bots")
        if not isinstance(bots, list):
            raise ValueError("صيغة ملف النسخة الاحتياطية غير صالحة")

        configs = payload.get("configs") if isinstance(payload.get("configs"), dict) else {}
        custom_outfits = payload.get("customOutfits")
        custom_emotes = payload.get("customEmotes")
        custom_commands = payload.get("customCommands")

        for b in bots:
            if not isinstance(b, dict) or not b.get("id"):
                continue
            bid = str(b["id"])
            if self.is_bot_deleted(bid):
                self.unmark_bot_deleted(bid)
            if self.get_bot(bid):
                self.update_bot(bid, b)
            else:
                self.create_bot(b)
            if bid in configs and isinstance(configs[bid], dict):
                self.save_bot_config(bid, copy.deepcopy(configs[bid]))

        if isinstance(custom_outfits, list):
            self.replace_all_custom_outfits(custom_outfits)
        if isinstance(custom_emotes, list):
            self.sync_custom_emotes(custom_emotes)
        if isinstance(custom_commands, list):
            self.save_all_custom_commands(custom_commands)

        return len(bots)
