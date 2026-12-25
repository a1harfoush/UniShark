from html import escape


VALID_PERSONALITIES = {"default", "aggressive", "lock-in", "cute"}


def normalize_personality(value: str | None) -> str:
    return value if value in VALID_PERSONALITIES else "default"


def apply_markdown_v2_personality(message: str, personality: str | None = None) -> str:
    personality = normalize_personality(personality)

    if personality == "aggressive":
        return (
            f"🚨🪖 *LISTEN UP, CADET\\.*\n"
            f"{message}\n\n"
            f"Stop doomscrolling\\. Open DULMS\\. Handle the target\\. No excuses, no side quests\\. 🫡"
        )
    if personality == "lock-in":
        return f"🎯 *LOCK\\-IN BRIEF*\n{message}\n\nSignal only\\. Main quest updated\\. ✅"
    if personality == "cute":
        return (
            f"🦈✨ *Tiny Shark Update\\!* ✨\n"
            f"{message}\n\n"
            f"Bestie the academic waters moved a lil\\. You got this fr fr 💅🌊📚"
        )
    return message


def apply_html_personality(message: str, personality: str | None = None) -> str:
    personality = normalize_personality(personality)

    if personality == "aggressive":
        return (
            f"<b>🚨🪖 LISTEN UP, CADET.</b>\n"
            f"{message}\n\n"
            "Stop doomscrolling. Open DULMS. Handle the target. No excuses, no side quests. 🫡"
        )
    if personality == "lock-in":
        return f"<b>🎯 LOCK-IN BRIEF</b>\n{message}\n\nSignal only. Main quest updated. ✅"
    if personality == "cute":
        return (
            f"<b>🦈✨ Tiny Shark Update!</b>\n"
            f"{message}\n\n"
            "Bestie the academic waters moved a lil. You got this fr fr 💅🌊📚"
        )
    return message


def html_line(label: str, value) -> str:
    return f"<b>{escape(str(label))}:</b> {escape(str(value or 'N/A'))}"
