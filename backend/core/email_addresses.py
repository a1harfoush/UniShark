import os

from email_validator import EmailNotValidError, validate_email


def placeholder_email(clerk_user_id: str) -> str:
    """Keep a unique, non-null address until Clerk supplies a real one."""
    return f"{clerk_user_id}@placeholder.invalid"


def notification_email(value: str | None) -> str | None:
    """Reject reserved domains and legacy addresses under the retired domain."""
    if not isinstance(value, str) or not value:
        return None
    try:
        address = validate_email(value.strip(), check_deliverability=False)
    except EmailNotValidError:
        return None
    if address.domain == "unishark.site" or address.domain.endswith(".unishark.site"):
        return None
    return address.normalized


def brevo_sender() -> dict[str, str] | None:
    email = notification_email(os.getenv("BREVO_SENDER_EMAIL"))
    if not email:
        return None
    name = os.getenv("BREVO_SENDER_NAME", "").strip() or "UniShark Alerts"
    return {"email": email, "name": name}
