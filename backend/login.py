"""Signing in with an email and a password. There is no sign-up: accounts are added on this computer, with

    .venv/bin/python login.py candidate someone@example.com

which asks for the password. Experts interview candidates, and can open the staff pages: for them, write "expert". If
there is an account already, this changes its role and password, and signs it out everywhere.

Whoever has not signed in uses the site as the account in GUEST_EMAIL, so nobody has to sign in to look around.
"""

import getpass
import hashlib
import hmac
import os
import secrets
import sys
import time
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field, StringConstraints
from starlette.requests import HTTPConnection

import store

COOKIE = "curated_login"
LASTS = 30 * 24 * 3600  # seconds until they have to sign in again
GUEST = os.environ.get("GUEST_EMAIL")  # who a visitor is without signing in. Without it, everyone has to sign in

router = APIRouter()


def scramble(password: str, salt: str) -> str:
    return hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt), n=2**14, r=8, p=5).hex()


def save_user(email: str, role: str, password: str) -> None:
    salt = secrets.token_hex(16)
    store.save_user(email.strip().lower(), role, f"{salt}${scramble(password, salt)}")


def fingerprint(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def user_of(connection: HTTPConnection) -> dict | None:
    """The email and role of whoever is signed in, or else of the guest. Also works for the voice agent's WebSocket."""
    token = connection.cookies.get(COOKIE)
    return (store.login(fingerprint(token)) if token else None) or (store.user(GUEST) if GUEST else None)


def signed_in(connection: HTTPConnection) -> dict:
    if user := user_of(connection):
        return user
    raise HTTPException(401, "Sign in first.")


User = Annotated[dict, Depends(signed_in)]


def expert(user: User) -> None:
    if user["role"] != "expert":
        raise HTTPException(403, "Only experts can do this.")


class Login(BaseModel):
    email: Annotated[str, StringConstraints(strip_whitespace=True, to_lower=True, max_length=254)]
    password: str = Field(max_length=200)


@router.post("/login")
def log_in(given: Login, response: Response) -> None:
    # Without an account there is still something to compare, so the time it takes doesn't tell who has one.
    salt, kept = (store.password(given.email) or "00$").split("$")
    if not hmac.compare_digest(scramble(given.password, salt), kept):
        raise HTTPException(403, "The email or password is wrong.")
    token = secrets.token_urlsafe(32)
    store.save_login(fingerprint(token), given.email, time.time() + LASTS)
    response.set_cookie(COOKIE, token, max_age=LASTS, httponly=True, samesite="lax")


@router.post("/logout")
def log_out(connection: HTTPConnection, response: Response) -> None:
    store.delete_login(fingerprint(connection.cookies.get(COOKIE, "")))
    response.delete_cookie(COOKIE, httponly=True, samesite="lax")


@router.get("/me")
def me(user: User) -> dict:
    return user


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("expert", "candidate") or "@" not in sys.argv[2]:
        sys.exit("Usage: .venv/bin/python login.py expert|candidate someone@example.com")
    chosen = getpass.getpass(f"Password for {sys.argv[2]}: ")
    if not chosen or chosen != getpass.getpass("Again: "):
        sys.exit("Nothing was saved: the passwords are empty or not the same.")
    save_user(sys.argv[2], sys.argv[1], chosen)
    print("Saved.")
