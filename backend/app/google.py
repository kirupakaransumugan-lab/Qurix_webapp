"""Checks a "Continue with Google" sign-in. The browser gets a signed token from Google; we check it here."""
import os

import jwt

from .validation import UserError

# Google's public keys. They change every few days, so they're fetched and kept for an hour.
KEYS = jwt.PyJWKClient("https://www.googleapis.com/oauth2/v3/certs", cache_jwk_set=True, lifespan=3600, timeout=10)
ISSUERS = ("accounts.google.com", "https://accounts.google.com")


def client_id() -> str | None:
    """Public: the browser needs it to show the Google button. Empty = the button stays off."""
    return os.getenv("GOOGLE_CLIENT_ID") or None


def check(credential) -> dict:
    """{ sub, email, name } of the Google account, or a UserError. Only Google can make a token that passes."""
    audience = client_id()
    if not audience:
        raise UserError("Google login isn't set up yet.", 503)
    if not isinstance(credential, str) or not 20 < len(credential) < 5000:
        raise UserError("Google login didn't work. Please try again.", 401)
    try:
        key = KEYS.get_signing_key_from_jwt(credential)
        claims = jwt.decode(credential, key.key, algorithms=["RS256"], audience=audience, issuer=ISSUERS,
                            options={"require": ["exp", "iat", "iss", "aud", "sub"]}, leeway=60)
    except jwt.PyJWKClientConnectionError:
        raise UserError("We couldn't reach Google. Please try again in a minute.", 503) from None
    except jwt.PyJWTError:   # forged, for another website, expired, or changed on the way
        raise UserError("Google login didn't work. Please try again.", 401) from None
    address = claims.get("email")
    # Only an address Google has confirmed belongs to this person may open (or link to) an account
    if claims.get("email_verified") is not True or not isinstance(address, str):
        raise UserError("Your Google account has no confirmed email address.", 401)
    name = claims.get("name") if isinstance(claims.get("name"), str) else ""
    return {"sub": str(claims["sub"])[:255], "email": address.strip().lower(), "name": name.strip()[:100]}
