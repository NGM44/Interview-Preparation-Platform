"""Practice with Mate: a coach that prepares someone for an interview, one question at a time.

    explain a part -> ask a question -> mark the answer -> next question, or next part
                           ^                   |
                           +-- what's missing -+   until the answer reaches the pass mark

With "explain first" off, the explaining is left out and Mate goes straight to the questions.

Code decides what happens next and works out the score. The model has three jobs: explain a part,
say what the learner's words mean and which key points they cover, and answer their questions.
Questions and key points are said word for word, so they sound the same every time.
"""

from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Literal

from langchain_core.messages import SystemMessage

from agent import SEARCH_RULE, SPOKEN, SYSTEM_PROMPT, llm, searching_llm, write
from session import FULL_FORMS, Reading, Session, State

EXPLAIN_PROMPT = """You are Mate, a patient interview coach talking to a learner. You are about to ask them questions on \
"{part}". First explain the basics out loud, from the material below.
- Explain every idea the questions need, one at a time, starting with the simplest. One or two short sentences each.
- Use simple words, and one everyday example.
- {full_forms}
- Under 150 words. Start with the first idea: no greeting, and no question at the end.
- The material may contain markup. Never read out tags, symbols or code.
- If the questions are about the learner's own experience, explain what a good answer does instead.

Questions you will ask afterwards:
{questions}

Material:
{notes}"""

ANSWER_PROMPT = """You are Mate, an interview coach in the middle of a practice session on "{part}". The learner just asked you \
something. Answer it in one to four short, simple sentences.
- Use the material below first. If it isn't there, answer from what you know.
- {search_rule}
- {full_forms}
- Don't ask a question back. The session carries on right after your answer.
- Never read out tags, symbols or code.

The current interview question: {question}

Material:
{notes}"""


@dataclass(kw_only=True)
class PracticeState(State):
    explained: set[str]  # titles of the parts already explained
    stage: Literal["explaining", "asking", "finished"] = "asking"
    explanation: str = ""  # kept so it can be repeated in the same words
    tries: int = 0
    revealed: bool = False  # whether the key points of the current question have been given


class Practice(Session):
    state: PracticeState
    speed = 0.9

    def __init__(self, plan: dict) -> None:
        self.title: str = plan["title"]
        self.pass_mark: int = plan["passMark"]
        self.vocabulary: list[str] = plan["vocabulary"]
        self.explain_first: bool = plan["explainFirst"]
        questions = {q["id"]: {**q, "part": p} for p in plan["parts"] for q in p["questions"]}
        done = set(plan["done"])
        state = PracticeState(
            left=[id for id in questions if id not in done],
            explained={q["part"]["title"] for id, q in questions.items() if id in done},
        )
        super().__init__(questions, state)
        self.opening = self.greeting()  # what a reply without text starts with

    def change(self, settings: dict) -> None:
        """The learner flipped the "explain first" switch. The next reply, without text, follows it."""
        self.explain_first = settings["explainFirst"]
        self.opening = "Okay, I'll explain first. " if self.explain_first else "Okay, straight to the question. "
        if self.state.left:  # turned on in the middle of a part, it explains that part
            self.state.explained.discard(self.current["part"]["title"])

    # ---- What happens next ----

    async def turn(self, text: str | None) -> AsyncIterator[str | dict]:
        state = self.state
        if text is None:
            yield self.opening
            async for part in self.move_on():
                yield part
            return
        if state.stage == "finished":
            async for part in self.answer():
                yield part
            return

        asking = state.stage == "asking"
        reading = await self.read(
            text,
            f"Mate asked this question, and is waiting for the answer:\n{self.current['question']}"
            if asking
            else "Mate just explained the basics and asked if the learner is ready for the question.",
        )
        match reading.kind:
            case "slower" | "faster":
                yield self.change_speed(reading.kind)
                yield f"Sure, I'll speak {reading.kind}. {self.where_we_were()}"
            case "wait":
                yield "Of course. Take your time."
            case "stop":
                yield "Good work today. Your progress is saved, so press pause, and we'll carry on from here next time."
            case "asks":
                async for part in self.answer():
                    yield part
                yield f" {self.where_we_were()}"
            case "repeat":
                yield self.current["question"] if asking else f"{state.explanation} {self.where_we_were()}"
            case _ if not asking:  # they have heard the explanation
                async for part in self.ask():
                    yield part
            case "ready":
                pass  # they are about to answer
            case "skip":
                async for part in self.skip():
                    yield part
            case "dont_know":
                state.revealed = True
                yield self.view(revealed=True)
                yield f"That's fine. Here is the answer in key points. {self.key_points(self.current['points'])} "
                yield f"Now you try. {self.current['question']}"
            case "answer":
                async for part in self.mark(reading):
                    yield part

    async def move_on(self) -> AsyncIterator[str | dict]:
        """Go to the next question. A new part is explained first, unless that is turned off."""
        state = self.state
        state.tries, state.revealed = 0, False
        if not state.left:
            state.stage = "finished"
            yield {"type": "practice", "stage": "finished"}
            yield (
                f"That was the last question. Every answer in {self.title} is now at {self.pass_mark} or above. "
                "Well done! If anything is still unclear, just ask me."
            )
            return
        part = self.current["part"]
        if not self.explain_first or part["title"] in state.explained:
            async for piece in self.ask():
                yield piece
            return

        state.stage, state.explanation = "explaining", ""
        state.explained.add(part["title"])  # also when they interrupt it
        yield self.view()
        yield f"First, the basics. {part['title']}. "
        prompt = EXPLAIN_PROMPT.format(
            part=part["title"],
            full_forms=FULL_FORMS,
            questions="\n".join(f"- {q['question']}" for q in part["questions"]),
            notes=part["notes"],
        )
        async for piece in write(llm, [SYSTEM_PROMPT, SystemMessage(prompt)]):
            if isinstance(piece, str):
                state.explanation += piece
            yield piece
        yield f" {self.where_we_were()}"

    async def ask(self) -> AsyncIterator[str | dict]:
        self.state.stage = "asking"
        yield self.view()
        number = len(self.questions) - len(self.state.left) + 1
        yield f"Question {number} of {len(self.questions)}. {self.current['question']}"

    async def skip(self) -> AsyncIterator[str | dict]:
        left = self.state.left
        if len(left) == 1:
            yield f"This is the only one left, so let's finish it. {self.current['question']}"
            return
        left.append(left.pop(0))
        yield "Okay, we'll come back to that one at the end. "
        async for part in self.move_on():
            yield part

    async def mark(self, reading: Reading) -> AsyncIterator[str | dict]:
        state, question = self.state, self.current["question"]
        points = self.current["points"]
        marks, score = self.score(reading)
        passed = score >= self.pass_mark
        state.tries += 1

        yield self.view(marks=marks, score=score, passed=passed, revealed=True)
        yield " ".join(filter(None, [reading.feedback, reading.wrong, f"That's {score} out of 10. "]))
        if passed:
            state.left.pop(0)
            async for part in self.move_on():
                yield part
            return

        if missed := [point for point, mark in zip(points, marks) if mark != "full"]:
            yield f"Here is what's missing. {self.key_points(missed)} "
        state.revealed = True
        if state.tries >= 3:
            yield "If you'd rather come back to it later, say skip. "
        yield f"Now say the whole answer once more. {question}"

    def record(self) -> dict:
        return {"kind": "practice", "title": self.title, "line": self.pass_mark, **super().record()}

    # ---- What to say ----

    def greeting(self) -> str:
        left, total = len(self.state.left), len(self.questions)
        if 0 < left < total:
            return f"Welcome back. You have {left} of {total} questions left in {self.title}. "
        return (
            f"Hi, I'm Mate. Let's practise {self.title}, slowly, one question at a time. "
            f"{'I explain the basics first, then ask' if self.explain_first else 'I ask, and you answer'}. "
            "Use your own words, or just say I don't know. "
            f"We move on when your answer reaches {self.pass_mark} out of 10. "
        )

    def key_points(self, points: list[str]) -> str:
        if len(points) == 1:
            return points[0]
        names = ["One", "Two", "Three", "Four", "Five", "Six"]
        return " ".join(f"{name}. {point}" for name, point in zip(names, points))

    def where_we_were(self) -> str:
        if self.state.stage == "asking":
            return f"Now, back to the question. {self.current['question']}"
        return "Shall I ask you the question now?"

    def view(self, **result) -> dict:
        """What the browser shows: the part, the question, and how the last answer did."""
        return {
            "type": "practice",
            "stage": self.state.stage,
            "part": self.current["part"]["title"],
            "question": self.current["id"],
            **result,
        }

    async def answer(self) -> AsyncIterator[str | dict]:
        """Answer something the learner asked, searching the web if needed."""
        question = self.current if self.state.left else list(self.questions.values())[-1]
        prompt = ANSWER_PROMPT.format(
            part=question["part"]["title"],
            search_rule=SEARCH_RULE,
            full_forms=FULL_FORMS,
            question=question["question"],
            notes=question["part"]["notes"],
        )
        messages = [SYSTEM_PROMPT, SystemMessage(prompt), *self.state.recent, SPOKEN]
        async for part in write(searching_llm, messages):
            yield part
