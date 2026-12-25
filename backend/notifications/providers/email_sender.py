# /backend/notifications/providers/email_sender.py
import os
import sib_api_v3_sdk
from sib_api_v3_sdk.rest import ApiException
import logging

from core.email_addresses import brevo_sender, notification_email


def send_email(recipient_email: str, recipient_name: str, subject: str, html_content: str):
    recipient_email = notification_email(recipient_email)
    if not recipient_email:
        return
    sender = brevo_sender()
    api_key = os.getenv("BREVO_API_KEY")
    if not sender or not api_key:
        logging.warning("Email skipped due to missing or invalid Brevo configuration")
        return

    configuration = sib_api_v3_sdk.Configuration()
    configuration.api_key['api-key'] = api_key
    api_instance = sib_api_v3_sdk.TransactionalEmailsApi(sib_api_v3_sdk.ApiClient(configuration))

    to = [{"email": recipient_email, "name": recipient_name}]

    send_smtp_email = sib_api_v3_sdk.SendSmtpEmail(
        to=to,
        sender=sender,
        subject=subject,
        html_content=html_content
    )

    try:
        api_instance.send_transac_email(send_smtp_email)
        logging.info("Email sent")
    except ApiException as e:
        logging.error("Email provider request failed")
