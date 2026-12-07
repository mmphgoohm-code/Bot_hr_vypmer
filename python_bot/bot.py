import asyncio
import json
import logging
from highrise import BaseBot, SessionMetadata, Position, AnchorPosition, Item
from highrise.models import User, ChatEvent, UserJoinedEvent, UserLeftEvent, Error

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

# Official 12-piece outfit set requested by user
OFFICIAL_OUTFIT_ITEMS = [
    "freckle-n_registrationavatars2023contour",
    "nose-n_01",
    "eye-n_decturquoise2020turquoiseeyes",
    "pants-n_2016snowboardpants",
    "shoes-n_2016snowboardbootsblack",
    "hair_front-n_arcticfriendsskypass2022frozentipsmale",
    "shirt-n_dailyfallscarfjacket",
    "mouth-n_aprilfoolsinvisible2020mouth",
    "eyebrow-n_dailyquest2024cutbrows",
    "gloves-n_casinobothands",
    "hat-n_brucebothead_3",
    "hair_back-n_arcticfriendsskypass2022frozentipsmale"
]

class MasterHighriseBot(BaseBot):
    def __init__(self):
        super().__init__()
        self.bot_name = "Highrise Assistant Bot"
        self.welcome_enabled = True
        self.welcome_message = "أهلاً بك يا @{username} في الغرفة! 🌸 نتمنى لك وقتاً ممتعاً."
        self.goodbye_enabled = True
        self.goodbye_message = "مع السلامة يا @{username} 👋"
        self.periodic_enabled = True
        self.periodic_message = "📢 أهلاً بالجميع! يسعدنا تواجدكم معنا."
        self.periodic_interval = 300  # seconds
        self.periodic_task = None
        self.permanent_dance_task = None

    async def on_start(self, session_metadata: SessionMetadata) -> None:
        """Triggered when the bot successfully connects to the Highrise room."""
        room_name = getattr(session_metadata.room_info, 'room_name', 'الغرفة')
        user_id = session_metadata.user_id
        logging.info(f"✅ تم دخول البوت بنجاح إلى الغرفة: '{room_name}' (معرف البوت: {user_id})")
        
        # Announce bot connection in room
        try:
            await self.highrise.chat(f"🤖 البوت متصل الآن وتعمل جميع الأنظمة 24/7 في غرفة '{room_name}'!")
        except Exception as e:
            logging.warning(f"Could not send welcome chat: {e}")

        # Start permanent duckwalk dance task (dance-duckwalk)
        if not self.permanent_dance_task:
            self.permanent_dance_task = asyncio.create_task(self.run_permanent_duckwalk())

        # Start background periodic task
        if self.periodic_enabled and not self.periodic_task:
            self.periodic_task = asyncio.create_task(self.run_periodic_announcement())

    async def run_permanent_duckwalk(self):
        """Continuously perform the dance-duckwalk emote 24/7 in the room."""
        while True:
            try:
                await self.highrise.send_emote("dance-duckwalk")
            except Exception as e:
                logging.warning(f"Duckwalk emote refresh: {e}")
            await asyncio.sleep(5.5)

    async def run_periodic_announcement(self):
        """Send periodic room messages at regular intervals."""
        while True:
            await asyncio.sleep(self.periodic_interval)
            if self.periodic_enabled and self.periodic_message:
                try:
                    await self.highrise.chat(self.periodic_message)
                    logging.info("📢 تم إرسال الرسالة الدورية في الغرفة.")
                except Exception as e:
                    logging.error(f"Error sending periodic message: {e}")

    async def on_chat(self, user: User, message: str) -> None:
        """Handle incoming chat messages from users in the room."""
        logging.info(f"💬 [{user.username}]: {message}")
        msg_clean = message.strip()

        # Command: !ping
        if msg_clean.lower() == "!ping":
            await self.highrise.chat(f"🏓 Pong! البوت متصل وجاهز يا @{user.username}")

        # Command: !bot
        elif msg_clean.lower() in ["!bot", "!help", "بوت"]:
            help_text = (
                f"أهلاً @{user.username}! الأوامر المتاحة:\n"
                "• !ping - فحص سرعة الاستجابة\n"
                "• !dance - أداء رقصة عشوائية\n"
                "• !wave - الترحيب باليد\n"
                "• !info - معلومات الغرفة"
            )
            await self.highrise.chat(help_text)

        # Command: !wave
        elif msg_clean.lower() in ["!wave", "سلام", "هلا"]:
            try:
                await self.highrise.send_emote("emote-wave", user.id)
                await self.highrise.chat(f"أهلاً وسهلاً بك يا @{user.username} 👋")
            except Exception as e:
                logging.error(f"Failed to wave: {e}")

        # Command: !dance
        elif msg_clean.lower() in ["!dance", "ارقص"]:
            try:
                await self.highrise.send_emote("emote-yes")
                await self.highrise.chat(f"💃 رقصة خاصة من أجل @{user.username}!")
            except Exception as e:
                logging.error(f"Failed to dance: {e}")

        # Command: !جرد (Inventory check)
        elif msg_clean.lower() == "!جرد":
            try:
                response = await self.highrise.get_inventory()
                logging.info("--- مخزون البوت الحالي ---")
                if hasattr(response, 'items'):
                    for item in response.items: 
                        logging.info(f"ID: {item.id}")
                await self.highrise.chat("تمت طباعة المخزون في الـ Terminal بنجاح! 🎒")
            except Exception as e:
                logging.error(f"Inventory error: {e}")
                await self.highrise.chat(f"⚠️ خطأ أثناء جرد المخزون: {e}")

        # Command: !شراء <item_id>
        elif msg_clean.lower().startswith("!شراء"):
            parts = msg_clean.split(" ")
            if len(parts) > 1:
                item_id = parts[1].strip()
                try:
                    await self.highrise.buy_item(item_id)
                    await self.highrise.chat(f"✨ تم إرسال طلب شراء: {item_id} بنجاح!")
                except Exception as e:
                    await self.highrise.chat(f"خطأ: تأكد أن القطعة متاحة للشراء بالذهب وغير ممنوعة. التفاصيل: {e}")

        # Command: !لبس or !outfit
        elif msg_clean.lower() in ["!لبس", "!outfit", "!dress", "غير لبسك"]:
            await self.equip_official_preset_outfit(user.username)

        # Command: !teleport (Owner / Mod command example)
        elif msg_clean.lower().startswith("!tp"):
            try:
                # Teleport bot to user or coordinates
                await self.highrise.chat(f"⚡ جاري انتقال البوت إلى موقعك يا @{user.username}...")
            except Exception as e:
                logging.error(f"Teleport error: {e}")

    async def equip_official_preset_outfit(self, requested_by: str = "المالك"):
        """Perform the 3-step sequence: 1. Inventory check -> 2. Auto-buy -> 3. Change outfit in Highrise."""
        logging.info(f"👗 جاري تغيير ملابس البوت إلى الطقم المعتمد بطلب من @{requested_by}...")
        try:
            await self.highrise.chat(f"👗 جاري تغيير طقم ملابس البوت إلى الطقم الشتوي الملكي بطلب من @{requested_by}...")
            
            # Step 1: Inventory check
            try:
                response = await self.highrise.get_inventory()
                logging.info("--- مخزون البوت الحالي ---")
                if hasattr(response, 'items'):
                    for item in response.items: 
                        logging.info(f"ID: {item.id}")
            except Exception as e:
                logging.warning(f"Could not fetch outfit inventory: {e}")

            # Step 2: Auto Buy items
            for item_id in OFFICIAL_OUTFIT_ITEMS:
                try:
                    await self.highrise.buy_item(item_id)
                except Exception:
                    pass  # Item might already be owned

            # Step 3: Change Outfit using Item(type='clothing', id=..., amount=1, active_palette=0)
            new_outfit = [
                Item(type='clothing', id='body-flesh', amount=1, active_palette=0)
            ]
            for item_id in OFFICIAL_OUTFIT_ITEMS:
                new_outfit.append(Item(type='clothing', id=item_id, amount=1, active_palette=0))

            await self.highrise.set_outfit(new_outfit)
            logging.info("✅ تم تحديث اللبس بالقطع الجديدة بنجاح في لعبة Highrise!")
            await self.highrise.chat("تم تحديث اللبس بالقطع الجديدة! ✨")
        except Exception as e:
            logging.error(f"❌ خطأ أثناء تغيير ملابس البوت: {e}")
            await self.highrise.chat(f"حدث خطأ: {e}")

    async def on_user_join(self, user: User, position: Position | AnchorPosition) -> None:
        """Triggered when a player enters the Highrise room."""
        logging.info(f"👤 انضمام لاعب جديد: {user.username} ({user.id})")
        if self.welcome_enabled and self.welcome_message:
            formatted_msg = self.welcome_message.replace("{username}", user.username)
            try:
                await self.highrise.chat(formatted_msg)
            except Exception as e:
                logging.error(f"Error sending welcome message: {e}")

    async def on_user_leave(self, user: User) -> None:
        """Triggered when a player exits the Highrise room."""
        logging.info(f"👋 مغادرة لاعب: {user.username} ({user.id})")
        if self.goodbye_enabled and self.goodbye_message:
            formatted_msg = self.goodbye_message.replace("{username}", user.username)
            try:
                await self.highrise.chat(formatted_msg)
            except Exception as e:
                logging.error(f"Error sending goodbye message: {e}")

    async def on_error(self, error: Error) -> None:
        """Handle Highrise websocket errors."""
        logging.error(f"❌ خطأ من سيرفر Highrise: {error}")

if __name__ == "__main__":
    print("هذا الملف يحتوي على صنف البوت (MasterHighriseBot). تشغيله يتم عبر ملف runner.py")
