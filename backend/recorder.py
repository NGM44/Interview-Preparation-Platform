"""Writes down a voice session while it happens, so that judge.py can look at it afterwards.

Only text and timings are kept, never the audio.
"""

import time

from agent import Agent
from session import Session


class Recording:
    """What was said, how Mate understood it, and how long the user waited. One entry for each reply."""

    def __init__(self, agent: Agent | Session, candidate: str | None = None) -> None:
        self.agent = agent
        self.about = {**agent.record(), "candidate": candidate}
        self.started = time.time()
        self.turns: list[dict] = []
        self.user_finished_at = 0.0

    def user_finished(self) -> None:
        """Their turn is over. It took a silence to notice, and they waited through that too."""
        self.user_finished_at = time.monotonic() - self.agent.patience_ms / 1000

    def begin(self, heard: str | None) -> None:
        """A new reply starts. Without `heard`, Mate speaks first, or a setting was changed."""
        self.turns.append(
            {"heard": heard, "understood": None, "reply": "", "unheard": "", "sources": [], "wait": None, "errors": []}
        )

    def take_back(self) -> None:
        """They carried on before hearing any of the reply, so it never happened."""
        self.turns.pop()

    def wrote(self, part: str | dict) -> None:
        if isinstance(part, str):
            self.turns[-1]["reply"] += part
        elif part["type"] == "sources":
            self.turns[-1]["sources"] += part["sources"]

    def understood(self) -> None:
        self.turns[-1]["understood"] = self.agent.understood

    def speaks(self) -> None:
        """Mate's voice is on its way. Only the first sound of a reply counts."""
        turn = self.turns[-1]
        if turn["heard"] and turn["wait"] is None:
            turn["wait"] = round(time.monotonic() - self.user_finished_at, 1)

    def cut_off(self, unheard: str) -> None:
        """They interrupted the latest reply, or left, and did not hear the end of it."""
        if self.turns:
            self.turns[-1]["unheard"] = unheard.strip()

    def error(self, message: str) -> None:
        if self.turns:
            self.turns[-1]["errors"].append(message)
