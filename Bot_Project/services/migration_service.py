import json
from pathlib import Path
from typing import Any, Dict

from database import DatabaseManager


def _read_json(path: Path, default: Any) -> Any:
    if not path.exists():
        return default
    try:
        with path.open("r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def migrate_legacy_json_directory(db: DatabaseManager, data_dir: str) -> Dict[str, int]:
    """Import legacy Node JSON data/ directory files into SQLite safely and idempotently."""
    base = Path(data_dir)
    if not base.exists() or not base.is_dir():
        raise FileNotFoundError(f"مجلد البيانات غير موجود: {data_dir}")

    stats = {
        "bots": 0,
        "configs": 0,
        "dms": 0,
        "custom_commands": 0,
        "custom_emotes": 0,
        "custom_outfits": 0,
        "teleport_points": 0,
        "user_aliases": 0,
    }

    deleted_ids = _read_json(base / "deleted_bot_ids.json", [])
    if isinstance(deleted_ids, list):
        for bid in deleted_ids:
            if isinstance(bid, str) and bid.startswith("bot_"):
                db.mark_bot_deleted(bid)

    cmds = _read_json(base / "custom_commands.json", None)
    if isinstance(cmds, list) and cmds:
        db.save_all_custom_commands(cmds)
        stats["custom_commands"] = len(cmds)

    emotes = _read_json(base / "custom_emotes.json", None)
    if isinstance(emotes, list) and emotes:
        db.sync_custom_emotes(emotes)
        stats["custom_emotes"] = len(emotes)

    outfits = _read_json(base / "custom_outfits.json", None)
    if isinstance(outfits, list) and outfits:
        db.replace_all_custom_outfits(outfits)
        stats["custom_outfits"] = len(outfits)

    global_tp = _read_json(base / "teleport_points.json", {})
    if isinstance(global_tp, dict) and global_tp:
        db.save_teleport_points(global_tp, room_id=None)
        stats["teleport_points"] += len(global_tp)

    global_aliases = _read_json(base / "user_aliases.json", {})
    if isinstance(global_aliases, dict) and global_aliases:
        db.save_user_aliases(global_aliases, room_id=None)
        stats["user_aliases"] += len(global_aliases)

    for p in base.glob("room_tp_*.json"):
        room_id = p.stem.replace("room_tp_", "", 1)
        tp = _read_json(p, {})
        if isinstance(tp, dict) and tp:
            db.save_teleport_points(tp, room_id=room_id)
            stats["teleport_points"] += len(tp)

    for p in base.glob("room_aliases_*.json"):
        room_id = p.stem.replace("room_aliases_", "", 1)
        al = _read_json(p, {})
        if isinstance(al, dict) and al:
            db.save_user_aliases(al, room_id=room_id)
            stats["user_aliases"] += len(al)

    bots = _read_json(base / "bots.json", [])
    if isinstance(bots, list):
        for b in bots:
            if not isinstance(b, dict) or not b.get("id"):
                continue
            bid = str(b["id"])
            if db.is_bot_deleted(bid):
                continue
            if db.get_bot(bid):
                db.update_bot(bid, b)
            else:
                db.create_bot(b)
            stats["bots"] += 1

            cfg = _read_json(base / f"bot_data_{bid}.json", None)
            if isinstance(cfg, dict):
                db.save_bot_config(bid, cfg)
                stats["configs"] += 1

            dms = _read_json(base / f"bot_dms_{bid}.json", [])
            if isinstance(dms, list):
                for m in dms:
                    if isinstance(m, dict):
                        db.add_bot_dm(bid, m)
                        stats["dms"] += 1

    return stats
