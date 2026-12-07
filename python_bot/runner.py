import os
import sys
import asyncio
import logging
from highrise import __main__ as hr_main
from bot import MasterHighriseBot

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

# Highrise Bot Connection Parameters
API_TOKEN = os.getenv("HIGHRISE_BOT_TOKEN", "af21f155280e7502833904a32788831da36a1573a47c3c7e0f8d3fb40fdba1b8")
ROOM_ID = os.getenv("HIGHRISE_ROOM_ID", "69af37ec41a3df60f7cfcc6a")

async def start_bot_with_auto_reconnect():
    """Keep the bot running 24/7 with infinite auto-reconnect loop."""
    print("=" * 60)
    print("🚀 بدء تشغيل بوت Highrise بلغة Python (الإصدار الحديث 25.x)")
    print(f"🏠 معرف الغرفة: {ROOM_ID}")
    print("=" * 60)

    while True:
        try:
            bot = MasterHighriseBot()
            bot_definition = hr_main.BotDefinition(bot, ROOM_ID, API_TOKEN)
            
            logging.info("📡 جاري الاتصال بسيرفرات Highrise WebSocket...")
            await hr_main.bot_runner(bot_definition.bot, bot_definition.room_id, bot_definition.api_token)
            
        except KeyboardInterrupt:
            logging.info("🛑 تم إيقاف البوت بواسطة المستخدم.")
            sys.exit(0)
        except Exception as e:
            logging.error(f"⚠️ حدث انقطاع في الاتصال: {e}")
            logging.info("🔄 جاري إعاده الاتصال تلقائياً خلال 5 ثوانٍ...")
            await asyncio.sleep(5)

if __name__ == "__main__":
    try:
        asyncio.run(start_bot_with_auto_reconnect())
    except KeyboardInterrupt:
        print("🛑 تم الخروج.")
