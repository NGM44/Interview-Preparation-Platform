"""The question bank: what one mock interview had to look up, so that the next one doesn't have to.

prepare.py looks for every question an interview needs in the site's own questions and in this bank. What neither has
is written once, from a lesson or from the web, and kept here. examiner.py then judges it, and only a question that
passed, or that an expert approved, is used again.

Every look-up is written down too. That shows how often something was already known, what had to be searched, and so
which lessons are worth writing. Neither table says who the candidate was.
"""

import asyncio
import hashlib
import json
import logging
import time
from collections import Counter
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Literal
from uuid import uuid4

from fastapi import APIRouter, Depends, FastAPI, HTTPException
from openai import OpenAIError

import login
import store
from examiner import examine
from rag import Passage, nearest

log = logging.getLogger("uvicorn.error")

DAY = 24 * 3600
LASTS = {"months": 90 * DAY, "years": 365 * DAY}  # how long a checked question is trusted
USABLE = ("ready", "approved")
MONTH = 30 * DAY
SAME_NEED = 0.68  # look-ups this much alike are about the same thing

# How an interview got a question: one of the site's, one from the bank, a new one from a lesson or the web, or none.
Found = Literal["site", "bank", "lesson", "web", "nothing"]

with store.connect() as setup:
    setup.executescript("""
create table if not exists bank (
    id text primary key,
    topic text not null,
    brief text not null,      -- what it checks, as the interview asked for it
    experience text not null, -- who it was written for
    question text not null, points text not null, trap text, notes text not null,
    origin text not null,     -- 'lesson' or 'web'
    sources text not null,    -- links
    material text not null,   -- the passages it was written from, for the judge
    created real not null,
    checked real not null,    -- when it was last compared with its sources
    lasts text not null,      -- 'months' or 'years', see LASTS
    state text not null,      -- 'judging', 'ready', 'unsure', 'approved' or 'rejected'
    verdict text,             -- what examiner.py found
    failed text               -- why it could not look
);
create table if not exists lookups (
    id integer primary key, at real not null,
    role text not null, topic text not null, brief text not null,
    found text not null,
    question text,            -- its id in the bank
    searches integer not null -- how many had to be paid for
);
create table if not exists site_checks (
    key text primary key,     -- made from the question, so a changed one is checked again
    fixed text not null,      -- the question after the check, or 'null' if it was rejected
    at real not null
);
""")


# ---- Questions ----


def questions() -> dict[str, dict]:
    """Every question that may be used again, by id."""
    with store.connect() as db:
        rows = db.execute(f"select * from bank where state in {USABLE}").fetchall()
    return {row["id"]: unpack(row) for row in rows}


def save(question: dict, brief: str, experience: str, origin: str, material: list[Passage]) -> str:
    """Keep a new question that was just checked, and have it judged."""
    id, now = uuid4().hex, time.time()
    with store.connect() as db:
        db.execute(
            "insert into bank values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'months', 'judging', null, null)",
            (
                id, question["topic"], brief, experience, question["question"], json.dumps(question["points"]),
                question["trap"], question["notes"], origin, json.dumps(question["sources"]),
                json.dumps([(p.title, p.text, p.url) for p in material]), now, now,
            ),
        )  # fmt: skip
    start(id)
    return id


def is_old(question: dict) -> bool:
    return time.time() - question["checked"] > LASTS[question["lasts"]]


def renew(id: str, question: dict | None) -> None:
    """An old question was checked again. None means that it no longer holds."""
    with store.connect() as db:
        if question is None:
            db.execute("update bank set state = 'unsure' where id = ?", (id,))
        else:
            changed = (question["question"], json.dumps(question["points"]), question["trap"], question["notes"])
            db.execute(
                "update bank set question = ?, points = ?, trap = ?, notes = ?, sources = ?, checked = ? where id = ?",
                (*changed, json.dumps(question["sources"]), time.time(), id),
            )


def unpack(row) -> dict:
    lists = {key: json.loads(row[key]) for key in ("points", "sources", "material")}
    return {**row, **lists, "verdict": json.loads(row["verdict"]) if row["verdict"] else None}


# ---- The site's own questions ----


def key_of(question: dict) -> str:
    said = json.dumps([question["question"], question["points"], question.get("trap")])
    return hashlib.sha256(said.encode()).hexdigest()


def site_check(question: dict) -> tuple[bool, dict | None]:
    """Whether this question of the site was checked in the last year, and how it came out of that."""
    with store.connect() as db:
        row = db.execute(
            "select fixed from site_checks where key = ? and at > ?", (key_of(question), time.time() - LASTS["years"])
        ).fetchone()
    return bool(row), json.loads(row["fixed"]) if row else None


def save_site_check(question: dict, fixed: dict | None) -> None:
    kept = fixed and {key: fixed[key] for key in ("question", "points", "trap", "sources")}
    with store.connect() as db:
        db.execute(
            "insert or replace into site_checks values (?, ?, ?)", (key_of(question), json.dumps(kept), time.time())
        )


# ---- Look-ups ----


def note(role: str, topic: str, brief: str, found: Found, question: str | None = None, searches: int = 0) -> None:
    with store.connect() as db:
        db.execute(
            "insert into lookups (at, role, topic, brief, found, question, searches) values (?, ?, ?, ?, ?, ?, ?)",
            (time.time(), role, topic, brief, found, question, searches),
        )


def counts(rows: list) -> dict:
    """How the questions of some interviews were found. A search is avoided when the bank or a lesson had it."""
    found = Counter(row["found"] for row in rows)
    return {
        "needed": len(rows),
        "known": found["site"] + found["bank"],
        "lesson": found["lesson"],
        "web": found["web"],
        "nothing": found["nothing"],
        "searches": sum(row["searches"] for row in rows),
        "avoided": found["bank"] + found["lesson"],
    }


# ---- Judging ----

judging: dict[str, asyncio.Task] = {}  # by question


def start(id: str) -> None:
    judging[id] = asyncio.create_task(look_at(id))
    judging[id].add_done_callback(lambda _: judging.pop(id, None))


async def look_at(id: str) -> None:
    try:
        verdict, failed = await examine(find(id)), None
    except Exception as error:
        log.exception("Judging a question failed")
        verdict, failed = None, str(error) or type(error).__name__
    with store.connect() as db:  # an expert may have decided in the meantime, and that counts more
        db.execute(
            "update bank set verdict = ?, failed = ?, lasts = coalesce(?, lasts), "
            "state = case state when 'judging' then ? else state end where id = ?",
            (
                verdict and json.dumps(verdict),
                failed,
                verdict and verdict["lasts"],
                "ready" if verdict and verdict["passed"] else "unsure",
                id,
            ),
        )


def find(id: str) -> dict:
    with store.connect() as db:
        row = db.execute("select * from bank where id = ?", (id,)).fetchone()
    if not row:
        raise HTTPException(404)
    return unpack(row)


# ---- For the staff page ----


@asynccontextmanager
async def catch_up(_: FastAPI) -> AsyncIterator[None]:
    """Judge the questions that were waiting when the server stopped."""
    with store.connect() as db:
        waiting = [row["id"] for row in db.execute("select id from bank where state = 'judging'")]
    for id in waiting:
        start(id)
    yield


router = APIRouter(lifespan=catch_up)


async def together(rows: list) -> list[dict]:
    """What had to be looked up on the web, most often first. The same need is worded differently each time."""
    texts = [f"{row['topic']}: {row['brief']}" for row in rows]
    try:
        alike = [dict(found) for found in await nearest(texts, texts, len(texts))]
    except OpenAIError:
        alike = [{n: 1.0} for n in range(len(texts))]
    groups: dict[int, dict] = {}  # by the look-up that came first in each
    for n, row in enumerate(rows):
        first = max(groups, key=lambda other: alike[n].get(other, 0.0), default=n)
        if alike[n].get(first, 0.0) < SAME_NEED:
            first = n
        group = groups.setdefault(first, {"topic": row["topic"], "brief": row["brief"], "times": 0, "last": row["at"]})
        group["times"] += 1
    return sorted(groups.values(), key=lambda group: -group["times"])


@router.get("/bank")
async def get_bank() -> dict:
    now = time.time()
    with store.connect() as db:
        made = [unpack(row) for row in db.execute("select * from bank order by created desc")]
        lookups = db.execute("select * from lookups order by at desc").fetchall()
    used = Counter(row["question"] for row in lookups if row["found"] == "bank")
    recent = [row for row in lookups if row["at"] > now - 3 * MONTH and row["found"] in ("web", "nothing")]
    without = ("material", "notes")
    return {
        "questions": [
            {**{key: value for key, value in q.items() if key not in without}, "used": used[q["id"]], "old": is_old(q)}
            for q in made
        ],
        "gaps": (await together(recent))[:12],
        "month": counts([row for row in lookups if row["at"] > now - MONTH]),
        "before": counts([row for row in lookups if now - MONTH >= row["at"] > now - 2 * MONTH]),
    }


@router.post("/bank/{id}/{decision}", dependencies=[Depends(login.expert)])
async def decide(id: str, decision: Literal["approve", "reject", "judge"]) -> None:
    find(id)
    state = {"approve": "approved", "reject": "rejected", "judge": "judging"}[decision]
    with store.connect() as db:
        db.execute("update bank set state = ? where id = ?", (state, id))
        if decision == "approve":  # an expert has just looked at it
            db.execute("update bank set checked = ? where id = ?", (time.time(), id))
    if decision == "judge" and id not in judging:
        start(id)
