"""Finding texts by what they mean: the site's lessons, saved questions, and web pages.

A text is turned into an embedding: a list of numbers that is close to those of texts with a similar meaning. Every
embedding is kept in the database, so the same text is never paid for twice.
"""

import hashlib
import re
from collections.abc import Iterable
from dataclasses import dataclass
from functools import cache, lru_cache
from pathlib import Path

import numpy as np
from openai import AsyncOpenAI

import store

EMBEDDER = "text-embedding-3-small"
LESSONS = Path(__file__).parent.parent / "frontend" / "content"
LONGEST = 1200  # letters in a passage
SAME_LESSON = 0.55  # a question and a lesson less alike than this are about different things

with store.connect() as setup:
    setup.execute("create table if not exists embeddings (key text primary key, vector blob not null)")


@dataclass(frozen=True)
class Passage:
    """A piece of a lesson or a web page, short enough to be about one thing."""

    title: str
    text: str
    url: str | None = None  # none for the site's own lessons
    lesson: str | None = None  # its id on the site, such as "rag/chunking"

    def __str__(self) -> str:
        return f"{self.title}\n{self.text}"


@cache
def client() -> AsyncOpenAI:
    return AsyncOpenAI()


async def embed(texts: list[str], keep: bool = True) -> np.ndarray:
    """One row of numbers for each text. Rows have length 1, so multiplying two of them says how alike they are."""
    keys = [hashlib.sha256(f"{EMBEDDER}\n{text}".encode()).hexdigest() for text in texts]
    known: dict[str, np.ndarray] = {}
    with store.connect() as db:
        for some in batches(list(dict.fromkeys(keys)), 500):
            rows = db.execute(f"select * from embeddings where key in ({','.join('?' * len(some))})", some)
            known |= {row["key"]: np.frombuffer(row["vector"], dtype=np.float32) for row in rows}
    missing = {key: text for key, text in zip(keys, texts) if key not in known}
    for some in batches(list(missing.items()), 200):
        answer = await client().embeddings.create(model=EMBEDDER, input=[text[:8000] or " " for _, text in some])
        made = {key: np.array(item.embedding, dtype=np.float32) for (key, _), item in zip(some, answer.data)}
        known |= made
        if keep:
            with store.connect() as db:
                rows = [(key, vector.tobytes()) for key, vector in made.items()]
                db.executemany("insert or replace into embeddings values (?, ?)", rows)
    return np.stack([known[key] for key in keys])


def batches(items: list, size: int) -> Iterable[list]:
    return (items[start : start + size] for start in range(0, len(items), size))


async def nearest(wanted: list[str], texts: list[str], count: int, keep: bool = True) -> list[list[tuple[int, float]]]:
    """For each wanted text, the closest others: their place in `texts`, and how alike they are, at most 1."""
    if not wanted or not texts:
        return [[] for _ in wanted]
    alike = await embed(wanted) @ (await embed(texts, keep)).T
    return [[(int(n), float(row[n])) for n in np.argsort(-row)[:count]] for row in alike]


async def best(wanted: str, passages: list[Passage], count: int, keep: bool = True) -> list[tuple[Passage, float]]:
    """The passages that say most about something."""
    found = await nearest([wanted], [str(p) for p in passages], count, keep)
    return [(passages[n], alike) for n, alike in found[0]]


async def lessons_for(questions: list[dict]) -> list[str | None]:
    """For each question, the id of the lesson that covers it, or None if no lesson does."""
    passages = lessons()
    texts = [f"{q['question']}\n{' '.join(q['points'])}" for q in questions]  # the points say what it is about
    found = await nearest(texts, [str(p) for p in passages], 1)
    return [passages[n].lesson if alike >= SAME_LESSON else None for ((n, alike),) in found]


# ---- Cutting texts into passages ----


def split(text: str, longest: int = LONGEST) -> list[str]:
    """Pieces that end where a paragraph ends, or a sentence if a paragraph is too long."""
    pieces: list[str] = []
    for paragraph in re.split(r"\n\s*\n", text):
        parts = [paragraph.strip()] if len(paragraph) <= longest else re.split(r"(?<=[.!?])\s+", paragraph.strip())
        for n, part in enumerate(parts):
            joint = " " if n else "\n\n"
            if pieces and len(pieces[-1]) + len(joint) + len(part) <= longest:
                pieces[-1] += joint + part
            else:
                pieces += [part[start : start + longest] for start in range(0, len(part), longest)]
    return [piece for piece in pieces if piece.strip()]


def lessons() -> list[Passage]:
    """Every lesson of the site in pieces. They are read again after one was changed."""
    return read_lessons(tuple((file, file.stat().st_mtime_ns) for file in sorted(LESSONS.glob("*/*.mdx"))))


@lru_cache(maxsize=1)
def read_lessons(files: tuple[tuple[Path, int], ...]) -> list[Passage]:
    passages = []
    for file, _ in files:
        id = f"{file.parent.name}/{file.stem}"
        lesson = f"{file.parent.name}, {file.stem.replace('-', ' ')}"
        text = re.sub(r"^(import|export) .*$", "", file.read_text(), flags=re.MULTILINE)
        text = re.sub(r"</?[A-Z][^>]*>", "", text)  # components such as <Callout>. What is inside them stays
        opening, *rest = re.split(r"^##+ (.+)$", text, flags=re.MULTILINE)
        sections = [(lesson, opening), *((f"{lesson}: {title}", part) for title, part in zip(rest[::2], rest[1::2]))]
        passages += [Passage(title, piece, lesson=id) for title, part in sections for piece in split(part)]
    return passages
