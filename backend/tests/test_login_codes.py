"""Email codes and Google login: the checks that run before the database."""
import time

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa

from app import google, mailer
from app.routes import auth
from app.validation import UserError

CLIENT = "test-client.apps.googleusercontent.com"


def test_codes_need_the_browsers_challenge(client):
    assert client.post("/api/auth/code", json={"code": "123456"}).status_code == 401
    assert client.post("/api/auth/code/resend").status_code == 401


@pytest.mark.parametrize("code", ["", "12345", "1234567", "12a456", None, 123456, " "], ids=repr)
def test_codes_must_be_six_digits(client, code):
    client.cookies.set(auth.CHALLENGE, "anything", path="/api/auth")
    assert client.post("/api/auth/code", json={"code": code}).status_code == 400


def test_too_many_code_tries(client):
    for _ in range(30):
        assert client.post("/api/auth/code", json={"code": "123456"}).status_code == 401
    assert client.post("/api/auth/code", json={"code": "123456"}).status_code == 429


def test_a_code_is_tied_to_its_challenge():
    first = auth.code_hash("a", "123456")
    assert len(first) == 64 and first == auth.code_hash("a", "123456")   # the same every time, so it can be checked later
    assert first != auth.code_hash("b", "123456")   # another browser's challenge
    assert first != auth.code_hash("a", "123457")


@pytest.mark.parametrize("address, shown", [("sam@gmail.com", "s***@gmail.com"), ("a@x.lk", "a***@x.lk"), ("kirupa@qurix.lk", "k*****@qurix.lk")])
def test_emails_are_masked(address, shown):
    assert auth.masked(address) == shown


def test_no_email_settings_means_no_codes(monkeypatch):
    for key in mailer.NEEDED:
        monkeypatch.delenv(key, raising=False)
    with pytest.raises(UserError) as err:
        mailer.send_code("a@example.com", "123456", "login", 10)
    assert err.value.status_code == 503


# ---------- Google ----------

KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


class FakeKeys:
    """Stands in for Google's key list, so tests never use the internet."""
    def get_signing_key_from_jwt(self, token):
        jwt.get_unverified_header(token)   # garbage fails here, as it does with Google's
        return type("Key", (), {"key": KEY.public_key()})()


def token(**change):
    claims = {"iss": "https://accounts.google.com", "aud": CLIENT, "sub": "1234567890", "email": "Sam@Gmail.com",
              "email_verified": True, "name": "Sam Perera", "iat": int(time.time()), "exp": int(time.time()) + 600}
    claims.update(change)
    claims = {k: v for k, v in claims.items() if v is not None}
    return jwt.encode(claims, KEY, algorithm="RS256", headers={"kid": "test"})


@pytest.fixture
def google_on(monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", CLIENT)
    monkeypatch.setattr(google, "KEYS", FakeKeys())


def test_google_is_off_without_a_client_id(client, monkeypatch):
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    assert client.get("/api/auth/config").json() == {"google": None}
    assert client.post("/api/auth/google", json={"credential": token()}).status_code == 503


def test_a_real_google_token_passes(google_on):
    assert google.check(token()) == {"sub": "1234567890", "email": "sam@gmail.com", "name": "Sam Perera"}


@pytest.mark.parametrize("change", [
    {"aud": "someone-elses-app"}, {"iss": "https://evil.example"}, {"exp": int(time.time()) - 3600},
    {"email_verified": False}, {"email_verified": "true"}, {"email": None}, {"sub": None},
], ids=str)
def test_bad_google_tokens_are_refused(google_on, change):
    with pytest.raises(UserError) as err:
        google.check(token(**change))
    assert err.value.status_code == 401


def test_a_token_signed_by_someone_else_is_refused(google_on):
    forged = jwt.encode({"iss": "https://accounts.google.com", "aud": CLIENT, "sub": "1", "email": "a@b.lk", "email_verified": True,
                         "iat": int(time.time()), "exp": int(time.time()) + 600},
                        rsa.generate_private_key(public_exponent=65537, key_size=2048), algorithm="RS256", headers={"kid": "test"})
    with pytest.raises(UserError):
        google.check(forged)


@pytest.mark.parametrize("credential", [None, "", "short", "x" * 6000, "not.a.token" * 3, 12345], ids=repr)
def test_google_garbage_is_refused(client, google_on, credential):
    assert client.post("/api/auth/google", json={"credential": credential}).status_code == 401
