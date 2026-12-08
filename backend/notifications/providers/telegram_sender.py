import asyncio
import logging
import os
import re

from telegram import Bot

from notifications.personality import apply_markdown_v2_personality

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
_MARKDOWN_V2 = re.compile(r"([\\_*\[\]()~\x60>#+\-=|{}.!])")
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)


def escape_markdown_v2(value) -> str:
    return _MARKDOWN_V2.sub(r"\\\1", str(value if value is not None else ""))


async def send_telegram_message(
    chat_id: str, message_text: str, personality: str = "default", *, formatted: bool = False,
):
    if not TELEGRAM_BOT_TOKEN:
        logging.error("TELEGRAM_BOT_TOKEN is not set.")
        return

    try:
        message = message_text if formatted else escape_markdown_v2(message_text)
        async with Bot(token=TELEGRAM_BOT_TOKEN) as bot:
            await bot.send_message(
                chat_id=chat_id, text=apply_markdown_v2_personality(message, personality),
                parse_mode="MarkdownV2",
            )
    except Exception:
        logging.error("Telegram send failed")


def send_telegram_sync(
    chat_id: str, message_text: str, personality: str = "default", *, formatted: bool = False,
):
    asyncio.run(send_telegram_message(chat_id, message_text, personality, formatted=formatted))
