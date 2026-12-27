"""Sends the 6-digit login codes. Settings come from backend/.env (see backend/README.md)."""
import logging
import os
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr, make_msgid

from .validation import UserError

log = logging.getLogger("uvicorn.error")
NEEDED = ("SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASSWORD", "MAIL_FROM")
WHY = {
    "login": "to finish logging in",
    "register": "to finish creating your account",
    "google": "to finish logging in with Google",
    "reset": "to choose a new password",
}


def ready() -> bool:
    return all(os.getenv(k) for k in NEEDED)


def send_code(to: str, code: str, purpose: str, minutes: int):
    """Raises a UserError the customer can read if the email can't be sent. The code itself is never logged."""
    if not ready():
        log.error("Email codes can't be sent: set %s in backend/.env", ", ".join(k for k in NEEDED if not os.getenv(k)))
        raise UserError("We can't send email codes right now. Please message us on WhatsApp.", 503)
    sender = os.environ["MAIL_FROM"]
    msg = EmailMessage()
    msg["Subject"] = f"{code} is your QURIX code"
    msg["From"] = formataddr(("QURIX", sender))
    msg["To"] = to
    msg["Message-ID"] = make_msgid(domain=sender.split("@")[-1])
    msg.set_content(
        f"Your QURIX code is: {code}\n\n"
        f"Type it on the website {WHY[purpose]}. It works for {minutes} minutes, once.\n\n"
        "Never share this code. QURIX will never ask you for it by phone or WhatsApp.\n"
        + ("If you didn't ask for a new password, ignore this email: your password stays the same.\n" if purpose == "reset" else
           "If you didn't try to log in, someone may know your password: change it, or ignore this email.\n")
    )
    port = int(os.environ["SMTP_PORT"])
    secure = ssl.create_default_context()   # checks the mail server's certificate
    try:
        # 465 is encrypted from the start; 587 starts plain and switches on encryption. Port 25 is blocked on AWS.
        if port == 465:
            server = smtplib.SMTP_SSL(os.environ["SMTP_HOST"], port, timeout=10, context=secure)
        else:
            server = smtplib.SMTP(os.environ["SMTP_HOST"], port, timeout=10)
            server.starttls(context=secure)
        with server:
            server.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
            server.send_message(msg)
    except (OSError, smtplib.SMTPException) as err:
        log.error("Email code to %s failed: %s", to.split("@")[-1], type(err).__name__)   # the domain only, not the address
        raise UserError("We couldn't send the email. Please try again in a minute.", 503) from None
