import copy
import json
from pathlib import Path
from typing import Any, Dict, List

SEED_FILE = Path(__file__).resolve().parent.parent / "database" / "seed_defaults.json"


def load_seed_defaults() -> Dict[str, Any]:
    if SEED_FILE.exists():
        try:
            with SEED_FILE.open("r", encoding="utf-8") as f:
                data = json.load(f)
                if isinstance(data, dict):
                    return data
        except Exception:
            pass
    return {
        "custom_commands": [],
        "custom_emotes": [],
        "custom_outfits": [],
        "teleport_points": {},
        "user_aliases": {},
    }


def build_default_bot_config() -> Dict[str, Any]:
    return copy.deepcopy({
        "welcome": {
            "enabled": True,
            "delay": 2,
            "messages": [
                "<#FFFFFF>𝑾<#F2F2F2>𝒆<#E5E5E5>𝒍<#D8D8D8>𝒄<#CCCCCC>𝒐<#BFBFBF>𝒎<#B3B3B3>𝒆 <#A6A6A6>𝒕<#999999>𝒐 <#8C8C8C>𝒕<#808080>𝒉<#737373>𝒆 <#666666>𝒓<#595959>𝒐<#4D4D4D>𝒐<#404040>𝒎 @username ✨"
            ],
            "color": "#FFFFFF",
            "targeted": {},
        },
        "goodbye": {
            "enabled": True,
            "messages": [
                "<#E6CCFF>𝑮<#D9B3FF>𝒐<#CC99FF>𝒐<#BF80FF>𝒅<#B366FF>𝒃<#A64DFF>𝒚<#9933FF>𝒆 <#8C1AFF>𝑼<#8000FF>𝒔<#7300E6>𝒆<#6600CC>𝒓 @username"
            ],
            "color": "#E6CCFF",
        },
        "periodic": {
            "enabled": True,
            "intervalMinutes": 4,
            "messages": [
                "✨ مرحباً بكم جميعاً في الغرفة! استمتعوا بالوقت والرقص معنا.",
                "📢 تذكير: يرجى احترام القوانين وعدم إزعاج الحاضرين.",
                "🌟 أهلاً وسهلاً بكم! اكتب /help لمعرفة الأوامر المتاحة.",
            ],
            "color": "#9B59B6",
        },
        "security": {
            "autoKickList": [],
            "vipFloorEnabled": False,
            "vipBounds": {"minX": 0, "maxX": 10, "minY": 5, "maxY": 15, "minZ": 0, "maxZ": 10},
            "pullTargetCoord": {"x": 0, "y": 0, "z": 0},
        },
        "roles": {
            "ownerUsername": "OwnerUser",
            "spiritualOwnerUsername": "XZRZo_oBANX",
            "spiritualOwners": ["XZRZo_oBANX", "M.h_a.me.d_O_O"],
            "admins": [],
            "vips": [],
        },
        "userAliases": {},
        "teleportPoints": {
            "down": None,
            "up": None,
            "vip": None,
        },
        "botHome": None,
        "saved_position": None,
        "bot_position": {"x": 0, "y": 0, "z": 0, "facing": "FrontRight"},
        "autoReturnToHome": True,
        "zeroGravityEnabled": False,
        "currentEmote": 0,
        "isEmoteLooping": False,
        "customEmotes": [],
        "emoteLimit": {
            "enabled": False,
            "maxLimit": 120,
            "limitMessage": "⚠️ عفواً @{user}، لا توجد رقصة مسجلة أعلى من رقم {max} في الغرفة!",
        },
        "botPermanentDance": {
            "enabled": True,
            "emoteStringId": "dance-duckwalk",
            "emoteNumber": 41,
            "intervalSeconds": 12.0,
        },
        "equippedItemIds": [],
        "activeColorPalettes": {"skin": 0, "hair": 0, "eyebrow": 0, "eye": 0, "mouth": 0},
    })


def get_default_commands() -> List[Dict[str, Any]]:
    return load_seed_defaults().get("custom_commands", [])


def get_default_emotes() -> List[Dict[str, Any]]:
    return load_seed_defaults().get("custom_emotes", [])
