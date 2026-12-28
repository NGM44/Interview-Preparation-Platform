"""Has every voice session judged when it ends, and gives the site the results."""

import asyncio
import logging
import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from statistics import median

from fastapi import APIRouter, Depends, FastAPI, HTTPException

import login
import store
from judge import compare, judge
from recorder import Recording

log = logging.getLogger("uvicorn.error")
judging: dict[str, asyncio.Task] = {}  # by session


def keep(recording: Recording) -> None:
    """Save a session that just ended, and have it judged. Never gets in the way of the voice server."""
    if not any(turn["heard"] for turn in recording.turns):
        return  # nobody said anything
    try:
        if id := store.save_session(recording.about, recording.turns, recording.started):
            start(id)
    except Exception:
        log.exception("The session could not be saved")


def start(id: str) -> None:
    judging[id] = asyncio.create_task(look_at(id))
    judging[id].add_done_callback(lambda _: judging.pop(id, None))


async def look_at(id: str) -> None:
    try:
        verdict, failed = await judge(store.sessions(id)[0]), None
    except Exception as error:
        log.exception("Judging a session failed")
        verdict, failed = None, str(error) or type(error).__name__
    store.save_verdict(id, verdict, failed)


@asynccontextmanager
async def catch_up(_: FastAPI) -> AsyncIterator[None]:
    """Judge the sessions that were waiting when the server stopped."""
    for session in store.sessions():
        if state(session) == "checking":
            start(session["id"])
    yield


router = APIRouter(lifespan=catch_up)
STAFF = [Depends(login.expert)]  # everyone can read the sessions, but only experts judge them again or delete them


@router.get("/sessions")
def get_sessions() -> list[dict]:
    return [summary(session) for session in store.sessions()]


@router.get("/candidates/{id}/sessions")
def get_candidate_sessions(id: str) -> list[dict]:
    return [summary(session) for session in store.sessions(candidate=id)]


@router.get("/sessions/{id}")
def get_session(id: str) -> dict:
    session = find(id)
    return {
        **summary(session),
        "failed": session["failed"],
        "questions": session["about"].get("questions", []),
        "line": session["about"].get("line"),
        "turns": session["turns"],
        "answers": compare(session),
        "faults": (session["verdict"] or {}).get("faults", []),
    }


@router.post("/sessions/{id}/judge", dependencies=STAFF)
async def judge_again(id: str) -> None:
    find(id)
    if id not in judging:
        store.save_verdict(id, None)
        start(id)


@router.delete("/sessions/{id}", dependencies=STAFF)
def delete_session(id: str) -> None:
    store.delete_session(id)


@router.get("/interviews/{id}/opinions")
def get_opinions(id: str) -> dict:
    """What the judge thinks of the scores in an interview, by question. It can have several sessions."""
    interview, sessions = store.interview(id), store.sessions(interview=id)
    if not interview:
        raise HTTPException(404)
    opinions = {
        session["turns"][answer["turn"]]["understood"]["question"]: answer
        for session in reversed(sessions)
        for answer in compare(session)
    }
    # The last session is only saved a moment after the interview ends.
    just_ended = not sessions and time.time() - (interview["finished"] or 0) < 30
    checking = just_ended or any(state(session) == "checking" for session in sessions)
    return {"checking": checking, "opinions": opinions}


def find(id: str) -> dict:
    if found := store.sessions(id):
        return found[0]
    raise HTTPException(404)


def state(session: dict) -> str:
    return "checked" if session["verdict"] else "failed" if session["failed"] else "checking"


def summary(session: dict) -> dict:
    turns, answers = session["turns"], compare(session)
    waits = [turn["wait"] for turn in turns if turn["wait"] is not None]
    return {
        "id": session["id"],
        "kind": session["about"]["kind"],
        "title": session["about"]["title"],
        "name": session["name"],
        "started": session["started"],
        "seconds": round(session["ended"] - session["started"]),
        "state": state(session),
        "replies": sum(bool(turn["heard"]) for turn in turns),
        "wait": round(median(waits), 1) if waits else None,
        "slowest": max(waits, default=None),
        "errors": sum(len(turn["errors"]) for turn in turns),
        "opinions": {name: sum(a["opinion"] == name for a in answers) for name in ("same", "generous", "strict")},
        "decisive": sum(a["decisive"] for a in answers),
        "found": [fault["fault"] for fault in (session["verdict"] or {}).get("faults", [])],
    }
