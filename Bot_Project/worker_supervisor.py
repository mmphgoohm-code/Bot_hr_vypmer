#!/usr/bin/env python3
"""
Standalone 24/7 Bot Supervisor for PythonAnywhere Paid Always-on Task or VPS.
Reads desiredStatus & queued commands from SQLite and keeps WebSocket bots alive continuously.
"""

import signal
import sys
import time
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from config import Config
from database import DatabaseManager
from services.bot_manager import BotManager


def main() -> None:
    db = DatabaseManager(Config.DATABASE_PATH)
    bm = BotManager(
        db=db,
        mode="threaded",
        ws_url=Config.HIGHRISE_BOT_WS_URL,
        webapi_base=Config.HIGHRISE_WEBAPI_BASE,
        gemini_api_key=Config.GEMINI_API_KEY,
    )

    running = True

    def _shutdown(signum, frame):
        nonlocal running
        running = False

    signal.signal(signal.SIGTERM, _shutdown)
    signal.signal(signal.SIGINT, _shutdown)

    print("[WorkerSupervisor] Started with SQLite:", Config.DATABASE_PATH, flush=True)
    while running:
        try:
            bots = db.list_bots(include_tokens=True)
            desired_run_ids = {
                b["id"]
                for b in bots
                if b.get("desiredStatus") == "running" and b.get("apiToken") and (b.get("roomId") or b.get("ownedRoomId"))
            }
            for bid in desired_run_ids:
                if not bm.is_running(bid):
                    bm.start_bot(bid)

            for b in bots:
                if b["id"] not in desired_run_ids and bm.is_running(b["id"]):
                    bm.stop_bot(b["id"])
        except Exception as exc:
            print(f"[WorkerSupervisor] Loop warning: {exc}", flush=True)

        time.sleep(3.0)

    bm.shutdown_all()
    print("[WorkerSupervisor] Stopped cleanly.", flush=True)


if __name__ == "__main__":
    main()
