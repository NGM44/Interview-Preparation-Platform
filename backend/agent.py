"""The brain: a LangChain chat model that remembers the conversation and streams its reply."""

import re
from collections.abc import AsyncIterator

from langchain_core.messages import AIMessage, BaseMessage, HumanMessage, SystemMessage
from langchain_core.runnables import Runnable
from langchain_openai import ChatOpenAI

SYSTEM_PROMPT = SystemMessage(
    "You are a friendly voice assistant in a live spoken conversation. "
    "Your words are read aloud, so talk the way people talk: short, natural sentences, "
    "usually one to three of them. Never use markdown, lists, emojis or code. "
    "Always speak English: your voice can't say anything else. "
    "The user's words come from speech recognition, so allow for small transcription errors."
)

# In a voice conversation, time to the first sentence matters most: skip the reasoning step and
# use the Responses API, which delivered it about twice as fast as Chat Completions when measured.
llm = ChatOpenAI(
    model="gpt-6-luna", reasoning={"effort": "none"}, use_responses_api=True, store=False
)

# The same model with a web search tool. OpenAI runs the search; the model decides when it needs one.
searching_llm = llm.bind_tools([{"type": "web_search", "search_context_size": "low"}])
SEARCH_RULE = (
    "If you don't know the answer, aren't sure, or it may have changed recently, search the web. "
    'Before you search, say one short sentence such as "Let me look that up." '
    "Never say links or site names: the user sees the sources on screen."
)
# Goes after the user's words. Web pages are full of code and long lists, and the model copies them otherwise.
SPOKEN = SystemMessage(
    "Your reply is spoken, not read. Use a few short sentences, and never code, commands or lists. If they ask for "
    "code, say in words what it does and which functions to look up."
)


SEARCH = [{"type": "web_search", "search_context_size": "low"}]


def model(name: str, search: bool = False) -> ChatOpenAI:
    """A model for work that nobody is waiting for in a conversation, so it may think first."""
    include = ["web_search_call.action.sources"] if search else None
    return ChatOpenAI(model=name, reasoning={"effort": "low"}, use_responses_api=True, store=False, include=include)


class Agent:
    """One conversation. It also says how it should sound, which the voice server follows."""

    llm: Runnable = llm
    speaks_first = False
    vocabulary: list[str] = []  # words that speech recognition should expect
    patience_ms = 300  # silence that ends the user's turn; if they were only pausing, they carry on
    speed = 1.0
    understood = None  # only sessions with questions work out what the words mean

    def __init__(self) -> None:
        self.messages: list[BaseMessage] = [SYSTEM_PROMPT]
        self.turn_start = len(self.messages)

    async def reply(self, text: str) -> AsyncIterator[str | dict]:
        """Yield the reply to what the user said as it is written, and events for the browser."""
        self.turn_start = len(self.messages)
        self.messages.append(HumanMessage(text))
        said = ""
        try:
            async for part in write(self.llm, [*self.messages, SPOKEN]):
                if isinstance(part, str):
                    said += part
                yield part
        finally:  # an interrupted reply is remembered as far as it was written
            if said:
                self.messages.append(AIMessage(said))

    def record(self) -> dict:
        """What the session is about, for the recording."""
        return {"kind": "chat", "title": "Voice Agent"}

    def take_back(self) -> None:
        """Forget the last turn: the user was only pausing, and will be answered in one go."""
        del self.messages[self.turn_start :]


# Web search writes its sources into the text, as ([site](url)) or [site](url). It arrives in small
# pieces, so an open bracket waits for the one that closes it.
LINK = r"\[[^\]]*\]\([^)]*\)"
CITATION = re.compile(rf"\s*\((?:[\s,;]*{LINK})+[\s,;]*\)|(?<![(\s,;])\s*{LINK}")
CITATION_START = re.compile(r"\s*\(?\[(?![^\]]*\][^(])|\s*\($|[\s*]+$")


async def write(model: Runnable, messages: list[BaseMessage]) -> AsyncIterator[str | dict]:
    """Stream a reply as plain words to say. Web pages it used come as a "sources" event."""
    held = ""  # text that may be the start of a citation or a bold mark
    block = None
    async for chunk in model.astream(messages):
        for part in chunk.content if isinstance(chunk.content, list) else []:
            if part.get("type") != "text":
                continue
            if block not in (None, part.get("index")):
                held += " "  # it carries on after a search
            block = part.get("index")
            held = CITATION.sub("", held + part.get("text", "")).replace("**", "").replace("`", "")
            cut = CITATION_START.search(held)
            ready, held = (held[: cut.start()], held[cut.start() :]) if cut else (held, "")
            if ready:
                yield ready
            pages = [a for a in part.get("annotations") or [] if a.get("type") == "url_citation"]
            if pages:
                yield {
                    "type": "sources",
                    "sources": [{"title": p.get("title") or p["url"], "url": p["url"]} for p in pages],
                }
    if held.strip():
        yield held
