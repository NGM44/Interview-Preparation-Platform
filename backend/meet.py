"""Google Calendar: when people are free, and events with a Google Meet link.

Everything happens in the Google account of the interviewer who was picked. Each of them connects theirs once in the
browser, and what Google gives in return is kept in data/google.json, so later bookings work without them. Google shows
when somebody who has not connected theirs is free only if their calendar is shared with that account.
"""

import asyncio
import base64
import json
import os
import secrets
import time
from datetime import UTC, datetime
from typing import Annotated
from urllib.parse import quote, urlencode

import httpx
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import PlainTextResponse, RedirectResponse, Response

import store

CLIENT = {
    "client_id": os.environ.get("GOOGLE_CLIENT_ID", "").strip(),
    "client_secret": os.environ.get("GOOGLE_CLIENT_SECRET", "").strip(),
}
FILE = store.FILE.parent / "google.json"  # the refresh token of each interviewer, by email

SIGN_IN = "https://accounts.google.com/o/oauth2/v2/auth"
TOKENS = "https://oauth2.googleapis.com/token"
API = "https://www.googleapis.com/calendar/v3"
EVENTS = "/calendars/primary/events"
# The least that is enough: events on an interviewer's own calendars, and free or busy on those shared with them.
SCOPES = [f"https://www.googleapis.com/auth/calendar.events.{part}" for part in ("owned", "freebusy")]
CALLBACK = "http://localhost:8001/google/callback"  # must also be listed in the Google Cloud console

router = APIRouter()
signing_in: dict[str, str] = {}  # the page to go back to, by the secret that Google hands back
access: dict[str, tuple[str, float]] = {}  # each interviewer's current token, and until when it works


class Refused(HTTPException):
    """Google did not do it. The reason is written for the person at the screen."""

    def __init__(self, why: str) -> None:
        super().__init__(502, why)


# ---- Connecting ----


def is_set_up() -> bool:
    return all(CLIENT.values())


def interviewers() -> dict[str, str]:
    """The refresh token of everyone who connected their calendar, by email."""
    return json.loads(FILE.read_text()) if FILE.exists() else {}


def keep(tokens: dict[str, str]) -> None:
    # Written next to it first, so that stopping halfway can't lose everyone's connection.
    new = FILE.with_suffix(".new")
    new.touch(mode=0o600)
    new.write_text(json.dumps(tokens))
    new.replace(FILE)


def forget(interviewer: str) -> None:
    access.pop(interviewer, None)
    keep({email: token for email, token in interviewers().items() if email != interviewer})


@router.get("/google/connect")
def connect(back: Annotated[str, Query(pattern=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?/live$")]) -> Response:
    if not is_set_up():
        return PlainTextResponse(
            "The Google settings are missing in backend/.env. The README says how to add them.", 409
        )
    secret = secrets.token_urlsafe()
    signing_in[secret] = back
    asked = {
        "client_id": CLIENT["client_id"],
        "redirect_uri": CALLBACK,
        "response_type": "code",
        "scope": " ".join(["openid", "email", *SCOPES]),
        "access_type": "offline",  # asks for a refresh token
        # Lets them choose the account. Without "consent", only the first sign-in gets a refresh token.
        "prompt": "select_account consent",
        "state": secret,
    }
    return RedirectResponse(f"{SIGN_IN}?{urlencode(asked)}")


@router.get("/google/callback")
async def callback(state: str = "", code: str = "") -> Response:
    back = signing_in.pop(state, None)
    if not back:
        return PlainTextResponse("This sign-in is too old. Go back to the site and connect again.", 400)
    if not code:
        return RedirectResponse(back)  # they pressed Cancel
    try:
        given = await tokens(grant_type="authorization_code", code=code, redirect_uri=CALLBACK)
    except Refused as refused:
        return PlainTextResponse(refused.detail, 502)
    # Straight from Google over https, so the signature does not have to be checked.
    payload = given["id_token"].split(".")[1]
    person = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))
    if not set(SCOPES) <= set(given["scope"].split()):
        return PlainTextResponse("Both calendar boxes have to be ticked. Go back to the site and connect again.", 403)
    interviewer = person["email"].lower()
    keep({**interviewers(), interviewer: given["refresh_token"]})
    remember(interviewer, given)
    return RedirectResponse(back)


async def tokens(interviewer: str | None = None, **asked: str) -> dict:
    """New tokens from Google. For an interviewer who connected before, say who it is."""
    response = await send("POST", TOKENS, data={**CLIENT, **asked})
    if response.is_success:
        return response.json()
    if interviewer and "invalid_grant" in response.text:
        forget(interviewer)
        raise Refused(f"Google ended the connection to {interviewer}. Reload the page and add them again.")
    raise Refused(f"Google did not accept the sign-in: {reason(response)}")


def remember(interviewer: str, given: dict) -> None:
    access[interviewer] = given["access_token"], time.time() + given["expires_in"] - 60


async def token_of(interviewer: str) -> str:
    if time.time() > access.get(interviewer, ("", 0))[1]:
        kept = interviewers().get(interviewer)
        if not kept:
            raise Refused(f"The Google Calendar of {interviewer} is not connected. Add them as an interviewer first.")
        remember(interviewer, await tokens(interviewer, grant_type="refresh_token", refresh_token=kept))
    return access[interviewer][0]


# ---- Calendar ----


async def busy(
    interviewer: str, people: list[str], start: float, end: float
) -> dict[str, list[tuple[float, float]] | None]:
    """When each person is busy, or None for somebody whose calendar can't be seen.

    Those who connected their calendar are asked themselves. For the others, it has to be shared with the interviewer.
    """
    connected = interviewers()
    asked: dict[str, list[str]] = {interviewer: []}
    for person in people:
        asked.setdefault(person if person in connected else interviewer, []).append(person)

    async def calendars(account: str) -> dict:
        body = {"timeMin": rfc(start), "timeMax": rfc(end), "items": [{"id": person} for person in asked[account]]}
        try:
            return (await call(account, "POST", "/freeBusy", json=body))["calendars"]
        except Refused:
            if account == interviewer:
                raise
            return {}  # nobody else's connection may get in the way of a booking

    answers = await asyncio.gather(*map(calendars, asked))
    found = {id.lower(): calendar for answer in answers for id, calendar in answer.items()}
    return {
        person: None
        if found.get(person, {"errors": True}).get("errors")
        else [(seconds(b["start"]), seconds(b["end"])) for b in found[person]["busy"]]
        for person in people
    }


async def invite(
    interviewer: str, title: str, about: str, start: float, end: float, guests: list[str]
) -> tuple[str, str]:
    """Add an event with a Meet link, and have Google email the guests. Returns the event's id and the link."""
    event = await call(
        interviewer,
        "POST",
        EVENTS,
        params={"conferenceDataVersion": 1},
        json={
            "summary": title,
            "description": about,
            "start": {"dateTime": rfc(start)},
            "end": {"dateTime": rfc(end)},
            "conferenceData": {
                "createRequest": {
                    "requestId": secrets.token_hex(16),
                    "conferenceSolutionKey": {"type": "hangoutsMeet"},
                }
            },
        },
    )
    path = f"{EVENTS}/{event['id']}"
    try:
        # Google makes the link in the background. Guests are added after that, so nobody gets an invite without one.
        for _ in range(10):
            if "hangoutLink" in event:
                break
            await asyncio.sleep(1)
            event = await call(interviewer, "GET", path)
        else:
            raise Refused("Google did not make a Meet link, so nobody was invited. Try again.")
        people = [{"email": interviewer, "responseStatus": "accepted"}, *({"email": guest} for guest in guests)]
        await call(interviewer, "PATCH", path, params={"sendUpdates": "all"}, json={"attendees": people})
    except BaseException:
        await cancel(interviewer, event["id"])
        raise
    return event["id"], event["hangoutLink"]


async def cancel(interviewer: str, event: str) -> None:
    """Remove an event. Google tells the guests, if there are any."""
    path = f"{EVENTS}/{quote(event, safe='')}"
    await call(interviewer, "DELETE", path, params={"sendUpdates": "all"}, gone_is_fine=True)


async def call(interviewer: str, method: str, path: str, gone_is_fine: bool = False, **request) -> dict:
    headers = {"Authorization": f"Bearer {await token_of(interviewer)}"}
    response = await send(method, API + path, headers=headers, **request)
    if response.is_success or (gone_is_fine and response.status_code in (404, 410)):
        return response.json() if response.is_success and response.content else {}
    if response.status_code == 401:
        access.pop(interviewer, None)  # asks for a new token next time
    raise Refused(f"Google Calendar answered: {reason(response)}")


async def send(method: str, url: str, **request) -> httpx.Response:
    try:
        async with httpx.AsyncClient(timeout=20) as google:
            return await google.request(method, url, **request)
    except httpx.HTTPError as error:
        raise Refused("Google can’t be reached. Check the internet connection, then try again.") from error


def reason(response: httpx.Response) -> str:
    try:
        body = response.json()
        error = body["error"]
        return error["message"] if isinstance(error, dict) else body.get("error_description", error)
    except (ValueError, KeyError, TypeError):
        return f"error {response.status_code}"


def rfc(at: float) -> str:
    return datetime.fromtimestamp(at, UTC).isoformat()


def seconds(written: str) -> float:
    return datetime.fromisoformat(written).timestamp()
