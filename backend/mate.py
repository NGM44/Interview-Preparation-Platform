"""Mate: the voice agent as a study companion that has read the lesson on the user's screen."""

from langchain_core.messages import SystemMessage

from agent import SEARCH_RULE, SYSTEM_PROMPT, Agent, searching_llm

MATE_PROMPT = """The user is reading the lesson below, and you are Mate, the study companion they ask when \
something is unclear.
- Answer from the lesson, with its own examples and numbers. If it doesn't cover the question, say so in a few words, \
then answer from what you know.
- {search_rule}
- When they need an idea explained you may take up to five sentences. If you can't tell which part they mean, ask.
- The lesson is written in MDX. Never read out tags, symbols or code: say what they mean instead.
- In a quiz, `answer` is the position of the correct option, counting from 0. Say the option itself, not its number.

# {title}

{text}"""


class Mate(Agent):
    llm = searching_llm

    def __init__(self, page: dict) -> None:
        super().__init__()
        lesson = MATE_PROMPT.format(search_rule=SEARCH_RULE, title=page["title"], text=page["text"])
        self.messages = [SYSTEM_PROMPT, SystemMessage(lesson)]
        self.page = page

    def record(self) -> dict:
        return {"kind": "lesson", "title": self.page["title"], "lesson": self.page["text"]}
