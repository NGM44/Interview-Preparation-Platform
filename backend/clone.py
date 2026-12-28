"""Clones of interviews that candidates described on the site: the same rounds and questions, asked by Mate.

A clone is saved like any other mock interview, so its results and weak answers work the same way. Only the
preparing is left out, because the questions are known. What is kept besides is its setting: the company, what
is said when a round starts, and what the first candidate wrote about each round.
"""

import json
from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import APIRouter
from pydantic import BaseModel, Field, StringConstraints

import store
from interview import Interview
from session import Reading

router = APIRouter()

Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5_000)]
Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]

SETTING = """The interview is for the role of {role} at {company}. {about}
The current round: {title} ({format})."""

FOR_FEEDBACK = """Background, only for writing the feedback. It changes nothing about kind, wrong or points.
{setting}
Another candidate had this same interview, and wrote about this round: "{story}"
Let the feedback say what this interviewer cares about, when it fits. None of it is about the learner."""

with store.connect() as setup:
    setup.execute(
        "create table if not exists clones ("
        "interview text primary key references interviews on delete cascade, about text not null, rounds text not null)"
    )


class Question(BaseModel):
    question: Text
    points: list[Text] = Field(min_length=1, max_length=6)
    trap: Text | None = None


class Round(BaseModel):
    title: Short
    format: Text
    story: Text
    scene: Text
    notes: Text
    questions: list[Question] = Field(min_length=1, max_length=10)


class NewClone(BaseModel):
    candidate: str | None  # their id, once they have one
    name: Short
    experience: Short
    role: Short
    company: Short
    about: Text
    terms: list[Short] = Field(max_length=100)
    rounds: list[Round] = Field(min_length=1, max_length=8)


@router.post("/interviews/clone")
def new_clone(new: NewClone) -> dict:
    candidate = store.save_candidate(new.candidate, new.name, new.experience)
    questions = [
        {**q.model_dump(), "topic": part.title, "notes": part.notes, "origin": "library", "sources": []}
        for part in new.rounds
        for q in part.questions
    ]
    job = {"role": new.role, "company": new.company, "jd": new.about, "terms": new.terms}
    interview = store.save_interview(candidate, job, questions)
    rounds = {part.title: part.model_dump(include={"title", "format", "story", "scene"}) for part in new.rounds}
    with store.connect() as db:
        db.execute("insert into clones values (?, ?, ?)", (interview, new.about, json.dumps(rounds)))
    return {"candidate": candidate, "id": interview}


def interviewer(id: str) -> Interview:
    """The agent for an interview, whether it is a clone or not."""
    with store.connect() as db:
        saved = db.execute(
            "select company, about, rounds from clones c join interviews i on i.id = c.interview where i.id = ?", (id,)
        ).fetchone()
    return Clone(id, saved["company"], saved["about"], json.loads(saved["rounds"])) if saved else Interview(id)


class Clone(Interview):
    def __init__(self, id: str, company: str, about: str, rounds: dict[str, dict]) -> None:
        super().__init__(id)
        self.company = company
        self.about = about
        self.rounds = rounds

    @property
    def round(self) -> dict:
        return self.rounds[self.current["topic"]]

    @property
    def setting(self) -> str:
        return SETTING.format(role=self.role, company=self.company, about=self.about, **self.round)

    def greeting(self) -> str:
        left, total = len(self.state.left), len(self.questions)
        if left < total:
            return super().greeting()
        rounds = f"{len(self.rounds)} rounds" if len(self.rounds) > 1 else "one round"
        return (
            f"Hello {self.name}, I'm Mate, and I'm your interviewer today for the role of {self.role} at {self.company}. "
            f"I have {total} questions in {rounds}, the same ones that another candidate was asked. "
            "Take your time, and answer each one as you would in a real interview. "
            "You will see how you did at the end. Let's begin. "
        )

    def question_text(self) -> str:
        """The question. The first one of a round comes after the scene."""
        ids = list(self.questions)
        before = ids.index(self.state.left[0]) - 1
        starts = before < 0 or self.questions[ids[before]]["topic"] != self.current["topic"]
        return f"{self.round['scene']} {super().question_text()}" if starts else super().question_text()

    def record(self) -> dict:
        """For the judge: the company and every round, because Mate may speak about any of them."""
        rounds = "\n".join(f"{r['title']} ({r['format']}): {r['scene']}" for r in self.rounds.values())
        return {**super().record(), "setting": f"The company is {self.company}. {self.about}\nThe rounds:\n{rounds}"}

    async def read(self, text: str, situation: str) -> Reading:
        background = FOR_FEEDBACK.format(setting=self.setting, story=self.round["story"])
        return await super().read(text, f"{situation}\n\n{background}")  # after it: in front, it blurs what kind means
