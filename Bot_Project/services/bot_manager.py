import json
import queue
import threading
from typing import Any, Dict, List, Optional, Set

from database import DatabaseManager
from services.bot_worker import BotWorker


class BotManager:
    """Manages active BotWorkers (threaded mode) or DB queue/state sync (WSGI mode) plus SSE hubs."""

    def __init__(
        self,
        db: DatabaseManager,
        mode: str = "threaded",
        ws_url: str = "wss://highrise.game/web/botapi",
        webapi_base: str = "https://webapi.highrise.game",
        gemini_api_key: str = "",
    ):
        self.db = db
        self.mode = mode  # "threaded" or "wsgi"
        self.ws_url = ws_url
        self.webapi_base = webapi_base
        self.gemini_api_key = gemini_api_key

        self._workers: Dict[str, BotWorker] = {}
        self._lock = threading.RLock()
        self._sse_subscribers: Dict[str, Set[queue.Queue]] = {}

    def subscribe_sse(self, bot_id: str) -> queue.Queue:
        q: queue.Queue = queue.Queue(maxsize=100)
        with self._lock:
            self._sse_subscribers.setdefault(bot_id, set()).add(q)
        return q

    def unsubscribe_sse(self, bot_id: str, q: queue.Queue) -> None:
        with self._lock:
            subs = self._sse_subscribers.get(bot_id)
            if subs and q in subs:
                subs.discard(q)

    def broadcast_sse(self, bot_id: str, event_name: str, payload: Any) -> None:
        msg = f"event: {event_name}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"
        with self._lock:
            targets = list(self._sse_subscribers.get(bot_id, set()))
            if bot_id == "__all__":
                targets = [q for sub_set in self._sse_subscribers.values() for q in sub_set]
        for q in targets:
            try:
                q.put_nowait(msg)
            except queue.Full:
                pass

    def is_running(self, bot_id: str) -> bool:
        if self.mode == "wsgi":
            bot = self.db.get_bot(bot_id)
            return bool(bot and bot.get("status") == "running" and bot.get("desiredStatus") != "stopped")
        with self._lock:
            w = self._workers.get(bot_id)
            return bool(w and w.is_alive())

    def start_bot(self, bot_id: str) -> bool:
        bot = self.db.get_bot(bot_id)
        if not bot or self.db.is_bot_deleted(bot_id):
            return False

        self.db.set_bot_status(bot_id, status="running", desired_status="running", clear_error=True)
        self.broadcast_sse(bot_id, "status", {"status": "running", "lastError": None})

        if self.mode == "wsgi":
            # In WSGI mode, worker_supervisor.py picks up desired_status='running' from SQLite
            return True

        with self._lock:
            existing = self._workers.get(bot_id)
            if existing and existing.is_alive():
                return True
            worker = BotWorker(
                bot_id=bot_id,
                db=self.db,
                ws_url=self.ws_url,
                webapi_base=self.webapi_base,
                gemini_api_key=self.gemini_api_key,
                event_callback=self.broadcast_sse,
            )
            self._workers[bot_id] = worker
            worker.start()
        return True

    def stop_bot(self, bot_id: str) -> None:
        self.db.set_bot_status(bot_id, status="stopped", desired_status="stopped")
        self.broadcast_sse(bot_id, "status", {"status": "stopped"})
        with self._lock:
            worker = self._workers.pop(bot_id, None)
        if worker:
            worker.stop()

    def restart_bot(self, bot_id: str) -> bool:
        self.stop_bot(bot_id)
        return self.start_bot(bot_id)

    def send_command(self, bot_id: str, command: str, payload: Any) -> bool:
        if self.mode == "wsgi":
            if not self.is_running(bot_id):
                return False
            self.db.enqueue_command(bot_id, command, payload)
            return True

        with self._lock:
            worker = self._workers.get(bot_id)
        if not worker or not worker.is_alive():
            return False
        self.db.enqueue_command(bot_id, command, payload)
        return True

    def get_active_processes_count(self) -> int:
        if self.mode == "wsgi":
            return sum(1 for b in self.db.list_bots(include_tokens=False) if b.get("status") == "running")
        with self._lock:
            return sum(1 for w in self._workers.values() if w.is_alive())

    def shutdown_all(self) -> None:
        with self._lock:
            workers = list(self._workers.values())
            self._workers.clear()
        for w in workers:
            try:
                w.stop()
            except Exception:
                pass
