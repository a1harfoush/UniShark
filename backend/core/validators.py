import re

SECRET_MASK = "********"
_DISCORD_WEBHOOK = re.compile(r"https://(?:discord|discordapp)\.com/api/webhooks/[0-9]+/[\w-]+", re.ASCII)


def is_discord_webhook_url(value: str | None) -> bool:
    return isinstance(value, str) and _DISCORD_WEBHOOK.fullmatch(value) is not None
