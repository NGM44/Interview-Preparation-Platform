"""The mock interviewer: asks the prepared questions one after another, and marks the answers silently.

Every answer is saved as soon as it is marked, so an interview can be stopped and continued. The candidate
sees the marks afterwards.
"""

from collections.abc import AsyncIterator

from langchain_core.messages import SystemMessage

import store
from agent import SPOKEN, SYSTEM_PROMPT, llm, write
from session import Session, State

CLARIFY_PROMPT = """You are interviewing a candidate for the job of {role}, and are waiting for the answer to the question \
below. The candidate just asked you something. Reply in one or two short sentences. {setting}
- If the question is unclear to them, say it in simpler words.
- Never give the answer, a hint, or your opinion of what they said. If they ask for that, say they will see it in the \
results after the interview.
- Don't ask the question again: that comes right after your reply.

The question: {question}"""

THANKS = ["Thank you.", "Okay, thank you.", "Alright."]  # never a sign of how good the answer was


class Interview(Session):
    setting = ""  # what is known about the company and the round, for the candidate's questions
    patience_ms = 2500  # longer answers have longer pauses

    def __init__(self, id: str) -> None:
        record = store.interview(id)
        if record is None:
            raise LookupError("This interview was deleted.")
        self.id = id
        self.role: str = record["role"]
        self.name: str = record["name"]
        self.vocabulary = record["terms"]
        questions = {q["id"]: q for q in record["questions"]}
        super().__init__(questions, State(left=[id for id, q in questions.items() if q["score"] is None]))

    async def turn(self, text: str | None) -> AsyncIterator[str | dict]:
        if text is None:
            yield self.greeting()
            yield self.next_question()
            yield self.question_text()
            return
        if not self.state.left:
            yield "The interview is over. Thank you again. Your results are on the screen."
            return

        question = self.current
        reading = await self.read(
            text,
            "This is a mock interview: Mate gives no answers until it is over. Asking for the answer or a hint is "
            f'"asks" here, not "dont_know".\nMate asked this question:\n{question["question"]}',
        )
        match reading.kind:
            case "answer":
                marks, score = self.score(reading)
                store.save_answer(question["id"], text, marks, score, reading.wrong, reading.feedback)
                for part in self.move_on(THANKS[len(self.state.left) % len(THANKS)]):
                    yield part
            case "dont_know" | "skip":
                store.save_answer(question["id"], text, ["missing"] * len(question["points"]), 0, None, "")
                for part in self.move_on("That's fine, let's move on."):
                    yield part
            case "asks":
                prompt = CLARIFY_PROMPT.format(role=self.role, question=question["question"], setting=self.setting)
                async for part in write(llm, [SYSTEM_PROMPT, SystemMessage(prompt), *self.state.recent[-2:], SPOKEN]):
                    yield part
                yield f" So, {question['question']}"
            case "repeat":
                yield question["question"]
            case "slower" | "faster":
                yield self.change_speed(reading.kind)
                yield f"Sure, I'll speak {reading.kind}. {question['question']}"
            case "wait":
                yield "Of course. Take your time."
            case "stop":
                yield "Okay, let's stop here. Your answers are saved. You can continue later, or finish and see your results."
            case "ready":
                pass  # they are about to answer

    def move_on(self, thanks: str) -> list[str | dict]:
        self.state.left.pop(0)
        if self.state.left:
            return [f"{thanks} ", self.next_question(), self.question_text()]
        store.finish_interview(self.id)
        return [
            f"{thanks} That was the last question. Thank you for your time, {self.name}. Your results are ready.",
            {"type": "interview", "stage": "finished"},
        ]

    def greeting(self) -> str:
        left, total = len(self.state.left), len(self.questions)
        if left < total:
            return f"Welcome back, {self.name}. Let's continue with your interview. "
        return (
            f"Hello {self.name}, I'm Mate, and I'm your interviewer today for the role of {self.role}. "
            f"I have {total} questions. Take your time, and answer each one as you would in a real interview. "
            "You will see how you did at the end. Let's begin. "
        )

    def question_text(self) -> str:
        return f"Question {self.number()}. {self.current['question']}"

    def record(self) -> dict:
        about = {"kind": "interview", "title": self.role, "interview": self.id, "line": store.WEAK_BELOW}
        return {**about, "setting": self.setting if self.state.left else "", **super().record()}

    def number(self) -> int:
        return len(self.questions) - len(self.state.left) + 1

    def next_question(self) -> dict:
        return {
            "type": "interview",
            "stage": "asking",
            "number": self.number(),
            "total": len(self.questions),
            "topic": self.current["topic"],
            "question": self.current["question"],
        }
