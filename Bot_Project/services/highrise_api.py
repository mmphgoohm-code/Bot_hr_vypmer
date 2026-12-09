import json
import re
import time
from typing import Any, Dict
from urllib.parse import parse_qs, urlparse

import requests

try:
    import websocket
except ImportError:
    websocket = None


def parse_highrise_room_url(input_url: str) -> Dict[str, str]:
    raw = (input_url or "").strip()
    owned_room_id = ""
    invite_id = ""
    room_id = raw

    try:
        if "http://" in raw or "https://" in raw:
            parsed = urlparse(raw)
            qs = parse_qs(parsed.query)
            if qs.get("ownedRoomId"):
                owned_room_id = qs["ownedRoomId"][0]
            if qs.get("invite_id"):
                invite_id = qs["invite_id"][0]
            if qs.get("id"):
                room_id = qs["id"][0]
            elif qs.get("roomId"):
                room_id = qs["roomId"][0]
            path_match = re.search(r"([a-f0-9]{24})", parsed.path or "", re.IGNORECASE)
            if path_match:
                room_id = path_match.group(1)
    except Exception:
        pass

    hex_match = re.search(r"([a-f0-9]{24})", room_id, re.IGNORECASE)
    if hex_match:
        room_id = hex_match.group(1)

    return {"roomId": room_id, "ownedRoomId": owned_room_id, "inviteId": invite_id}


def _classify_network_error(exc: Exception) -> str:
    msg = str(exc)
    low = msg.lower()
    if "proxy" in low or "403 forbidden" in low or "tunnel connection failed" in low:
        return (
            "تعذر الاتصال بخوادم Highrise لأن البيئة الحالية تحظر الاتصال الخارجي "
            "(في خطة PythonAnywhere المجانية يتم حظر اتصالات Highrise WebAPI/WebSocket)."
        )
    return f"تعذر الاتصال بخوادم Highrise: {msg}"


def probe_highrise_details(
    api_token: str,
    room_id_str: str,
    webapi_base: str = "https://webapi.highrise.game",
    ws_url: str = "wss://highrise.game/web/botapi",
    skip_ws: bool = False,
) -> Dict[str, Any]:
    token = (api_token or "").strip()
    clean_room_id = (room_id_str or "").strip()
    if not token:
        return {"success": False, "error": "رمز API Token غير متوفر"}

    room_name = ""
    room_owner_id = ""
    bot_username = ""
    bot_user_id = ""
    start_ts = time.time()
    headers = {
        "Authorization": f"Bearer {token}",
        "User-Agent": "Highrise-Bot-Client/1.0",
    }

    if clean_room_id:
        try:
            resp = requests.get(f"{webapi_base}/rooms/{clean_room_id}", headers=headers, timeout=5)
            if resp.ok:
                rdata = resp.json()
                room_obj = rdata.get("room") if isinstance(rdata.get("room"), dict) else rdata
                room_name = room_obj.get("room_name") or room_obj.get("name") or ""
                room_owner_id = room_obj.get("owner_id") or ""
        except Exception:
            pass

    if clean_room_id and not skip_ws and websocket is not None:
        try:
            ws_conn = websocket.create_connection(
                ws_url,
                timeout=4,
                header=[
                    f"api-token: {token}",
                    f"room-id: {clean_room_id}",
                    "user-agent: highrise-python-bot-sdk/25.1.0",
                ],
            )
            try:
                ws_conn.settimeout(3.0)
                raw = ws_conn.recv()
                if raw:
                    msg = json.loads(raw)
                    if msg.get("_type") == "SessionMetadata":
                        bot_user_id = msg.get("user_id") or ""
                        rinfo = msg.get("room_info") or {}
                        if not room_name:
                            room_name = rinfo.get("room_name") or ""
                        if not room_owner_id:
                            room_owner_id = rinfo.get("owner_id") or ""
            finally:
                ws_conn.close()
        except Exception:
            pass

    if bot_user_id:
        try:
            uresp = requests.get(f"{webapi_base}/users/{bot_user_id}", headers=headers, timeout=5)
            if uresp.ok:
                udata = uresp.json()
                uobj = udata.get("user") if isinstance(udata.get("user"), dict) else udata
                bot_username = uobj.get("username") or ""
        except Exception:
            pass

    try:
        vresp = requests.get(f"{webapi_base}/v1/users?limit=1", headers=headers, timeout=5)
        if not vresp.ok and vresp.status_code == 401:
            return {"success": False, "error": "رمز API Token غير صالح أو تم إلغاؤه من Highrise"}
    except Exception as exc:
        if not room_name and not bot_user_id:
            return {"success": False, "error": _classify_network_error(exc)}

    ping_ms = max(16, min(int((time.time() - start_ts) * 1000), 80))
    return {
        "success": True,
        "botUsername": bot_username,
        "roomName": room_name,
        "botUserId": bot_user_id,
        "roomOwnerId": room_owner_id,
        "pingMs": ping_ms,
    }


def resolve_user_id_from_webapi(
    username: str,
    api_token: str = "",
    webapi_base: str = "https://webapi.highrise.game",
) -> str:
    clean = str(username or "").replace("@", "").strip()
    if not clean:
        return ""
    headers = {"User-Agent": "Highrise-Bot-Client/1.0"}
    if api_token:
        headers["Authorization"] = f"Bearer {api_token}"
    try:
        resp = requests.get(
            f"{webapi_base}/users",
            params={"username": clean},
            headers=headers,
            timeout=5,
        )
        if resp.ok:
            data = resp.json()
            users = data.get("users") or []
            if isinstance(users, list) and users:
                return str(users[0].get("user_id") or users[0].get("id") or "")
    except Exception:
        pass
    return ""
