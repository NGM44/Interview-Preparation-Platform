"""Live mock interviews: a person interviews the learner on Google Meet. meet.py talks to Google."""

import asyncio
import time
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, StringConstraints

import login
import meet
import store
from login import User

MINUTES = 45

router = APIRouter()
booking = asyncio.Lock()  # one at a time, so that two people can't take the same time

Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
Email = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, to_lower=True, max_length=254, pattern=r"^[^@\s,<>]+@[^@\s,<>]+\.[^@\s,<>]+$"
    ),
]


@router.get("/live")
def get_live(user: User) -> dict:
    return {
        "user": user,
        "setup": not meet.is_set_up(),
        "interviewers": list(meet.interviewers()),
        "minutes": MINUTES,
        "interviews": [interview for interview in store.live_interviews() if may_see(user, interview)],
    }


@router.get("/live/busy")
async def get_busy(
    user: User,
    interviewer: Email,
    start: float,
    end: float,
    person: Annotated[list[Email], Query(max_length=20, default_factory=list)],
) -> list[dict]:
    """When every interviewer and each other person is busy. `busy` is null for a calendar that can't be seen."""
    if user["role"] == "candidate":
        person = [user["email"]]  # the calendars of others are none of their business
    found = await meet.busy(interviewer, everyone(interviewer, [*meet.interviewers(), *person]), start, end)
    return [{"email": email, "busy": times} for email, times in found.items()]


class NewLive(BaseModel):
    interviewer: Email
    name: Short
    email: Email
    topic: Short
    note: Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
    guests: list[Email] = Field(max_length=10)
    starts: float


@router.post("/live")
async def book(user: User, new: NewLive) -> dict:
    if user["role"] == "candidate":
        new.email, new.guests = user["email"], []  # only experts invite other people
    ends = new.starts + MINUTES * 60
    if new.starts < time.time():
        raise HTTPException(409, "This time has passed. Pick another one.")
    people = everyone(new.interviewer, [new.email, *new.guests])
    async with booking:
        # The page may have been open for a while, so look again.
        for person, times in (await meet.busy(new.interviewer, people, new.starts, ends)).items():
            if times:
                raise HTTPException(409, f"{person} is no longer free at this time. Pick another one.")
        event, link = await meet.invite(
            new.interviewer,
            title=f"Live mock interview: {new.name}",
            about="\n\n".join(filter(None, [f"Topic: {new.topic}", new.note])),
            start=new.starts,
            end=ends,
            guests=people[1:],
        )
        id = store.save_live(new.name, new.email, new.topic, people[1:], new.starts, ends, event, link, new.interviewer)
    return {"id": id}


@router.delete("/live/{id}")
async def delete(user: User, id: str) -> None:
    """Cancel an interview that is still to come, which Google tells everyone. A past one only leaves the list."""
    for interview in store.live_interviews(id):
        if not may_see(user, interview):
            raise HTTPException(404)
        if interview["ends"] > time.time():
            await meet.cancel(interview["interviewer"], interview["event"])
        store.delete_live(id)


@router.delete("/live/interviewers/{email}", dependencies=[Depends(login.expert)])
async def remove_interviewer(email: str) -> None:
    """Take an interviewer off the list, and forget the connection to their calendar."""
    async with booking:
        # Without the connection, these could not be cancelled any more.
        if any(i["interviewer"] == email and i["ends"] > time.time() for i in store.live_interviews()):
            raise HTTPException(409, f"{email} still has interviews to come. Cancel those first.")
        meet.forget(email)


def may_see(user: dict, interview: dict) -> bool:
    """Candidates only have to do with their own interviews."""
    return user["role"] == "expert" or interview["email"] == user["email"]


def everyone(interviewer: str, guests: list[str]) -> list[str]:
    """The interviewer first, and nobody twice."""
    return list(dict.fromkeys([interviewer, *guests]))
