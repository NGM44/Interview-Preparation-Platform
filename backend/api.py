"""The web addresses the site uses for mock interviews: preparing one, one on a single skill, results, and weaknesses."""

import base64
import binascii
import json
import logging
from collections.abc import AsyncIterator
from typing import Annotated, Literal

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from openai import OpenAIError
from pydantic import BaseModel, Field, StringConstraints

import store
from clone import Question
from prepare import Unreadable, prepare, read_file
from rag import lessons_for

log = logging.getLogger("uvicorn.error")
router = APIRouter()

Short = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]


class NewInterview(BaseModel):
    candidate: str | None  # their id, once they have one
    name: Short
    experience: Short
    count: Literal[5, 10, 15]
    text: str = Field(max_length=100_000)
    file: str | None = Field(max_length=7_000_000)  # base64, so up to 5 MB
    library: list[dict]  # the site's own questions, grouped by topic


@router.post("/interviews")
async def new_interview(new: NewInterview) -> StreamingResponse:
    """Prepare an interview. Answers with one JSON line for each step, the last one with its id."""

    async def steps() -> AsyncIterator[dict]:
        candidate = store.save_candidate(new.candidate, new.name, new.experience)
        yield {"stage": "saved", "candidate": candidate}
        try:
            jd = read_file(base64.b64decode(new.file, validate=True)) if new.file else new.text
            asked = store.asked_before(candidate)
            async for step in prepare(jd, new.experience, new.count, new.library, asked):
                if "questions" in step:
                    step = {"stage": "ready", "id": store.save_interview(candidate, step["job"], step["questions"])}
                yield step
        except (Unreadable, binascii.Error) as error:
            yield {"stage": "failed", "message": str(error)}
        except Exception as error:
            log.exception("Preparing an interview failed")
            yield {"stage": "failed", "message": f"The questions could not be prepared: {error}"}

    async def lines() -> AsyncIterator[str]:
        async for step in steps():
            yield json.dumps(step) + "\n"

    return StreamingResponse(lines(), media_type="application/x-ndjson")


class SkillPart(BaseModel):
    title: Short
    notes: str = Field(max_length=100_000)  # a whole lesson
    questions: list[Question] = Field(min_length=1, max_length=30)


class NewSkillInterview(BaseModel):
    candidate: str | None  # their id, once they have one
    name: Short
    experience: Short
    role: Short
    terms: list[Short] = Field(max_length=100)
    parts: list[SkillPart] = Field(min_length=1, max_length=30)


@router.post("/interviews/skill")
def new_skill_interview(new: NewSkillInterview) -> dict:
    """An interview on one skill, with the site's own questions. They are known, so nothing has to be prepared."""
    candidate = store.save_candidate(new.candidate, new.name, new.experience)
    questions = [
        {**q.model_dump(), "topic": part.title, "notes": part.notes, "origin": "library", "sources": []}
        for part in new.parts
        for q in part.questions
    ]
    job = {"role": new.role, "company": None, "jd": "", "terms": new.terms}
    return {"candidate": candidate, "id": store.save_interview(candidate, job, questions)}


@router.get("/candidates/{id}")
async def get_candidate(id: str) -> dict:
    """The candidate with their answers, each with the lesson that covers it. A job's topics have names of their own,
    so without the lesson a weak answer would not lead back to anything on the site."""
    candidate = store.candidate(id) or not_found()
    answers = [answer for interview in candidate["interviews"] for answer in interview["answers"]]
    try:
        found = await lessons_for(answers)
    except OpenAIError:  # only a question that was never compared before needs it
        log.exception("Finding the lessons for the answers failed")
        found = [None] * len(answers)
    for answer, lesson in zip(answers, found):
        answer["lesson"] = lesson
    return candidate


@router.get("/candidates/{id}/weaknesses")
def get_weaknesses(id: str, interview: str | None = None) -> dict:
    return store.weaknesses(id, interview) or not_found()


@router.post("/interviews/{id}/finish")
def finish(id: str) -> None:
    store.finish_interview(id)


@router.delete("/interviews/{id}")
def delete(id: str) -> None:
    store.delete_interview(id)


class Training(BaseModel):
    score: int = Field(ge=0, le=10)


@router.post("/questions/{id}/training")
def save_training(id: str, training: Training) -> None:
    store.save_training(id, training.score)


def not_found() -> dict:
    raise HTTPException(404)
