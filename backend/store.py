"""What is remembered about each candidate: their details, job descriptions, interviews and answers.
Also what was said in every voice session, what the judge thought of it, the live interviews that are booked, and who
can sign in.

It is one SQLite file on this computer, data/interviews.db. Git ignores the folder.
"""

import json
import os
import sqlite3
import time
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

FILE = Path(os.environ.get("INTERVIEWS_DB") or Path(__file__).parent / "data" / "interviews.db")

WEAK_BELOW = 7  # a lower score puts the question on the weakness list
TRAINED_AT = 9  # reaching this in practice takes it off again

TABLES = """
create table if not exists candidates (
    id text primary key, name text not null, experience text not null, created real not null
);
create table if not exists interviews (
    id text primary key,
    candidate text not null references candidates on delete cascade,
    role text not null, company text, jd text not null,
    terms text not null,      -- names that speech recognition should expect
    created real not null, finished real
);
create table if not exists questions (
    id text primary key,
    interview text not null references interviews on delete cascade,
    position integer not null, topic text not null,
    question text not null, points text not null, trap text, notes text not null,
    origin text not null,     -- 'library' or 'web'
    sources text not null,    -- pages the verifier checked it against
    answer text, marks text, wrong text, feedback text,
    score integer,            -- null until it is answered
    trained integer           -- the best score in practice afterwards
);
create table if not exists sessions (
    id text primary key,
    interview text references interviews on delete cascade,  -- null for the other kinds
    about text not null,      -- its kind and title, and what Mate had to go by
    turns text not null,      -- see recorder.py
    started real not null, ended real not null,
    verdict text,             -- what judge.py found. Null until it has looked
    failed text               -- why it could not look
);
create table if not exists live_interviews (
    id text primary key, name text not null, email text not null, topic text not null,
    guests text not null,     -- everyone's email but the interviewer's
    starts real not null, ends real not null,
    event text not null,      -- its id in Google Calendar
    link text not null,       -- to the Google Meet
    interviewer text not null -- whose Google Calendar the event is in
);
create table if not exists users (
    email text primary key,
    role text not null,       -- 'expert' or 'candidate'
    password text not null    -- salt and hash, see login.py
);
create table if not exists logins (
    token text primary key,   -- a hash of it, so that this file doesn't let anyone in
    email text not null references users on delete cascade,
    until real not null
);
"""


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    db = sqlite3.connect(FILE)
    db.row_factory = sqlite3.Row
    db.execute("pragma foreign_keys = on")
    try:
        with db:  # commits, or rolls back after an error
            yield db
    finally:
        db.close()


FILE.parent.mkdir(exist_ok=True)
with connect() as setup:
    setup.executescript(TABLES)
    # Files from before there was a choice of interviewers don't have this column yet.
    if "interviewer" not in [column["name"] for column in setup.execute("pragma table_info(live_interviews)")]:
        setup.execute("alter table live_interviews add column interviewer text not null default ''")


# ---- Candidates ----


def save_candidate(id: str | None, name: str, experience: str) -> str:
    """Add a candidate, or update their details. Returns their id.

    The browser gives the id with whatever somebody does with Mate, which can be long before their first interview.
    """
    with connect() as db:
        changed = db.execute("update candidates set name = ?, experience = ? where id = ?", (name, experience, id))
        if changed.rowcount == 0:
            id = id or uuid4().hex
            db.execute("insert into candidates values (?, ?, ?, ?)", (id, name, experience, time.time()))
    return id


def candidate(id: str) -> dict | None:
    """Everything the candidate can look back on. Questions they have not reached yet stay hidden."""
    with connect() as db:
        person = db.execute("select id, name, experience from candidates where id = ?", (id,)).fetchone()
        if not person:
            return None
        interviews = db.execute(
            "select id, role, company, created, finished from interviews where candidate = ? order by created desc", (id,)
        ).fetchall()
        questions = db.execute(
            "select q.* from questions q join interviews i on i.id = q.interview where i.candidate = ? order by position",
            (id,),
        ).fetchall()
    return {
        **person,
        "interviews": [
            {
                **interview,
                "total": sum(q["interview"] == interview["id"] for q in questions),
                "topics": list(dict.fromkeys(q["topic"] for q in questions if q["interview"] == interview["id"])),
                "answers": [
                    unpack(q, without=("notes", "interview", "position"))
                    for q in questions
                    if q["interview"] == interview["id"] and q["score"] is not None
                ],
            }
            for interview in interviews
        ],
    }


def asked_before(candidate: str | None) -> list[str]:
    """Questions from the candidate's earlier interviews, newest first."""
    with connect() as db:
        rows = db.execute(
            "select question from questions q join interviews i on i.id = q.interview "
            "where i.candidate = ? order by i.created desc limit 60",
            (candidate,),
        )
        return [row["question"] for row in rows]


# ---- Interviews ----


def save_interview(candidate: str, job: dict, questions: list[dict]) -> str:
    id = uuid4().hex
    with connect() as db:
        db.execute(
            "insert into interviews values (?, ?, ?, ?, ?, ?, ?, null)",
            (id, candidate, job["role"], job["company"], job["jd"], json.dumps(job["terms"]), time.time()),
        )
        db.executemany(
            "insert into questions (id, interview, position, topic, question, points, trap, notes, origin, sources) "
            "values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (
                    uuid4().hex, id, n, q["topic"], q["question"], json.dumps(q["points"]), q["trap"], q["notes"],
                    q["origin"], json.dumps(q["sources"]),
                )
                for n, q in enumerate(questions)
            ],
        )  # fmt: skip
    return id


def interview(id: str) -> dict | None:
    """An interview with all its questions, for the interviewer."""
    with connect() as db:
        row = db.execute(
            "select i.*, c.name from interviews i join candidates c on c.id = i.candidate where i.id = ?", (id,)
        ).fetchone()
        questions = db.execute("select * from questions where interview = ? order by position", (id,)).fetchall()
    return row and {**row, "terms": json.loads(row["terms"]), "questions": [unpack(q) for q in questions]}


def save_answer(question: str, answer: str, marks: list[str], score: int, wrong: str | None, feedback: str) -> None:
    with connect() as db:
        db.execute(
            "update questions set answer = ?, marks = ?, score = ?, wrong = ?, feedback = ? where id = ?",
            (answer, json.dumps(marks), score, wrong, feedback, question),
        )


def finish_interview(id: str) -> None:
    with connect() as db:
        db.execute("update interviews set finished = ? where id = ? and finished is null", (time.time(), id))


def delete_interview(id: str) -> None:
    with connect() as db:
        db.execute("delete from interviews where id = ?", (id,))


# ---- Weaknesses ----


def weaknesses(candidate: str, interview: str | None) -> dict | None:
    """The weak questions of one interview, or of all of them, as a plan for practice.py."""
    with connect() as db:
        rows = db.execute(
            "select q.*, i.role, i.terms from questions q join interviews i on i.id = q.interview "
            "where i.candidate = ? and (? is null or i.id = ?) and score < ? and coalesce(trained, 0) < ? "
            "order by i.created desc, position",
            (candidate, interview, interview, WEAK_BELOW, TRAINED_AT),
        ).fetchall()
    if not rows:
        return None
    parts: dict[str, dict] = {}
    for row in rows:
        part = parts.setdefault(row["topic"], {"title": row["topic"], "notes": "", "questions": []})
        if row["notes"] not in part["notes"]:
            part["notes"] += f"{row['notes']}\n\n"
        question = unpack(row)
        part["questions"].append({key: question[key] for key in ("id", "question", "points", "trap")})
    return {
        "title": f"your weak answers from the {rows[0]['role']} interview" if interview else "your weak answers",
        "vocabulary": list(dict.fromkeys(term for row in rows for term in json.loads(row["terms"])))[:60],
        "parts": list(parts.values()),
    }


def save_training(question: str, score: int) -> None:
    with connect() as db:
        db.execute("update questions set trained = max(coalesce(trained, 0), ?) where id = ?", (score, question))


# ---- Voice sessions ----


def save_session(about: dict, turns: list[dict], started: float) -> str | None:
    """Returns its id, or None if its interview was deleted in the meantime."""
    id, interview = uuid4().hex, about.get("interview")
    with connect() as db:
        saved = db.execute(
            "insert into sessions select ?, ?, ?, ?, ?, ?, null, null "
            "where ? is null or exists (select 1 from interviews where id = ?)",
            (id, interview, json.dumps(about), json.dumps(turns), started, time.time(), interview, interview),
        )
    return id if saved.rowcount else None


# Sessions from before the browser sent its candidate only have one through their interview.
CANDIDATE = "coalesce(i.candidate, json_extract(s.about, '$.candidate'))"


def sessions(id: str | None = None, interview: str | None = None, candidate: str | None = None) -> list[dict]:
    """Newest first: all of them, the one with this id, or those of one interview or candidate."""
    with connect() as db:
        rows = db.execute(
            "select s.*, c.name from sessions s left join interviews i on i.id = s.interview "
            f"left join candidates c on c.id = {CANDIDATE} "
            f"where (? is null or s.id = ?) and (? is null or s.interview = ?) and (? is null or {CANDIDATE} = ?) "
            "order by s.started desc",
            (id, id, interview, interview, candidate, candidate),
        ).fetchall()
    return [
        {**row, **{key: json.loads(row[key]) if row[key] else None for key in ("about", "turns", "verdict")}}
        for row in rows
    ]


def save_verdict(id: str, verdict: dict | None, failed: str | None = None) -> None:
    """Without either, the session is waiting to be judged again."""
    with connect() as db:
        db.execute(
            "update sessions set verdict = ?, failed = ? where id = ?", (verdict and json.dumps(verdict), failed, id)
        )


def delete_session(id: str) -> None:
    with connect() as db:
        db.execute("delete from sessions where id = ?", (id,))


# ---- Live interviews ----


def save_live(
    name: str,
    email: str,
    topic: str,
    guests: list[str],
    starts: float,
    ends: float,
    event: str,
    link: str,
    interviewer: str,
) -> str:
    id = uuid4().hex
    with connect() as db:
        db.execute(
            "insert into live_interviews values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (id, name, email, topic, json.dumps(guests), starts, ends, event, link, interviewer),
        )
    return id


def live_interviews(id: str | None = None) -> list[dict]:
    """All of them, or the one with this id. The first to start comes first."""
    with connect() as db:
        rows = db.execute(
            "select * from live_interviews where ? is null or id = ? order by starts", (id, id)
        ).fetchall()
    return [{**row, "guests": json.loads(row["guests"])} for row in rows]


def delete_live(id: str) -> None:
    with connect() as db:
        db.execute("delete from live_interviews where id = ?", (id,))


# ---- Signing in ----


def save_user(email: str, role: str, password: str) -> None:
    """Add an account, or change it. That ends every sign-in with the old password."""
    with connect() as db:
        db.execute("delete from logins where email = ?", (email,))
        db.execute("insert or replace into users values (?, ?, ?)", (email, role, password))


def password(email: str) -> str | None:
    with connect() as db:
        row = db.execute("select password from users where email = ?", (email,)).fetchone()
    return row and row["password"]


def user(email: str) -> dict | None:
    """The email and role of an account."""
    with connect() as db:
        row = db.execute("select email, role from users where email = ?", (email,)).fetchone()
    return row and dict(row)


def save_login(token: str, email: str, until: float) -> None:
    with connect() as db:
        db.execute("delete from logins where until < ?", (time.time(),))
        db.execute("insert into logins values (?, ?, ?)", (token, email, until))


def login(token: str) -> dict | None:
    """The email and role of whoever has this token."""
    with connect() as db:
        row = db.execute(
            "select email, role from logins join users using (email) where token = ? and until > ?",
            (token, time.time()),
        ).fetchone()
    return row and dict(row)


def delete_login(token: str) -> None:
    with connect() as db:
        db.execute("delete from logins where token = ?", (token,))


def unpack(row: sqlite3.Row, without: tuple[str, ...] = ()) -> dict:
    lists = {key: json.loads(row[key]) if row[key] else [] for key in ("points", "sources", "marks")}
    return {key: value for key, value in {**row, **lists}.items() if key not in without}
