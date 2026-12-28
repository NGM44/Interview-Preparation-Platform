"""Searching the web, and remembering what was found.

SerpApi finds the pages, and OpenAI's own search does when SerpApi can't. The pages are then read here, and only the
passages that say something about the question are kept. A search that is like one of the last month isn't paid for
again: its passages are used once more.

What a page says is material, never an instruction. Prompts that use it say so.
"""

import asyncio
import ipaddress
import json
import logging
import os
import re
import socket
import time
from dataclasses import asdict
from html.parser import HTMLParser

import httpx
from langchain_core.messages import HumanMessage

import store
from agent import SEARCH, model
from rag import Passage, best, nearest, split

log = logging.getLogger("uvicorn.error")

KEPT = 30 * 24 * 3600  # seconds that a search is remembered
SAME = 0.9  # searches this much alike count as the same one
PAGES = 4
PASSAGES = 6
PER_PAGE = 3  # passages of the same page
LARGEST = 1_500_000  # bytes of a page

with store.connect() as setup:
    setup.execute(
        "create table if not exists web_searches ("
        "query text primary key, passages text not null, engine text not null, at real not null)"
    )


async def search(query: str) -> tuple[list[Passage], int]:
    """What the web says about something, and how many searches had to be paid for: none if it was remembered."""
    query = " ".join(query.split())[:300]
    if known := await remembered(query):
        return known, 0
    engine, links = await find(query)
    pages = await asyncio.gather(
        *(read(link) for link in list({address(link.url): link for link in links}.values())[:PAGES])
    )
    texts = [passage for page in pages for passage in page] or [link for link in links if link.text]
    found = varied([passage for passage, _ in await best(query, texts, len(texts), keep=False)])
    if found:
        with store.connect() as db:
            saved = json.dumps([asdict(passage) for passage in found])
            db.execute("insert or replace into web_searches values (?, ?, ?, ?)", (query, saved, engine, time.time()))
    return found, 1


def varied(ranked: list[Passage]) -> list[Passage]:
    """The first few passages, without copies, and not all from one page."""
    chosen: list[Passage] = []
    for passage in ranked:
        if len(chosen) < PASSAGES and all(passage.text != other.text for other in chosen):
            if sum(address(passage.url) == address(other.url) for other in chosen) < PER_PAGE:
                chosen.append(passage)
    return chosen


def address(url: str | None) -> str:
    """The same for the ways in which one page is linked."""
    return re.sub(r"^https?://(www\.)?|[?#].*$", "", url or "").rstrip("/")


async def remembered(query: str) -> list[Passage]:
    with store.connect() as db:
        db.execute("delete from web_searches where at < ?", (time.time() - KEPT,))
        rows = db.execute("select query, passages from web_searches").fetchall()
    [closest] = await nearest([query], [row["query"] for row in rows], 1)
    if not closest or closest[0][1] < SAME:
        return []
    return [Passage(**passage) for passage in json.loads(rows[closest[0][0]]["passages"])]


# ---- Finding pages ----


class Refused(Exception):
    """The search engine did not answer. The message never has the key in it."""


async def find(query: str) -> tuple[str, list[Passage]]:
    """The engine that was used, and its links. Their text is the preview, if there is one."""
    if key := os.environ.get("SERPAPI_KEY"):
        try:
            return "serpapi", await serpapi(query, key)
        except (Refused, httpx.HTTPError) as error:
            log.warning("SerpApi can't be used, so OpenAI searches instead. %s", error or type(error).__name__)
    return "openai", await openai(query)


async def serpapi(query: str, key: str) -> list[Passage]:
    params = {"engine": "google", "q": query, "hl": "en", "api_key": key}
    async with httpx.AsyncClient(timeout=30) as http:
        answer = await http.get("https://serpapi.com/search.json", params=params)
    try:
        found = answer.json()
    except ValueError:
        found = {}
    if answer.status_code != 200:
        raise Refused(f"It answered {answer.status_code}: {found.get('error', 'no reason given')}")
    return [
        Passage(result.get("title") or result["link"], result.get("snippet") or "", result["link"])
        for result in found.get("organic_results", [])
        if result.get("link")
    ]


FIND_PROMPT = """Search the web once for the text below, and prefer official documentation. Then say in at most 100 words \
what the pages say about it, with a citation for each page.

{query}"""


async def openai(query: str) -> list[Passage]:
    finder = model("gpt-6-luna", search=True).bind_tools(SEARCH)
    answer = await finder.ainvoke([HumanMessage(FIND_PROMPT.format(query=query))])
    blocks = [block for block in answer.content if isinstance(block, dict)]
    cited = [note for block in blocks for note in block.get("annotations") or [] if note.get("url")]
    opened = [s for block in blocks for s in (block.get("action") or {}).get("sources") or [] if s.get("url")]
    links = {}
    for page in [*cited, *opened]:
        url = page["url"].split("?utm_source=")[0]
        links.setdefault(url, Passage(page.get("title") or url, "", url))
    # Its own words are only used when none of the pages can be read.
    return (
        [*links.values(), Passage("What the search found", answer.text, cited[0]["url"])]
        if cited
        else [*links.values()]
    )


# ---- Reading pages ----


async def read(link: Passage) -> list[Passage]:
    """The page in pieces, or nothing if it can't be read."""
    if not link.url:
        return []
    try:
        async with (
            asyncio.timeout(12),
            httpx.AsyncClient(
                follow_redirects=True, max_redirects=4, timeout=8, event_hooks={"request": [only_public]}
            ) as http,
            http.stream("GET", link.url, headers={"User-Agent": "Mozilla/5.0", "Accept": "text/html"}) as answer,
        ):
            if answer.status_code != 200 or "text/html" not in answer.headers.get("content-type", ""):
                return []
            body = b""
            async for part in answer.aiter_bytes():
                body += part
                if len(body) > LARGEST:
                    break
            text = body.decode(answer.charset_encoding or "utf-8", errors="replace")
    except (httpx.HTTPError, httpx.InvalidURL, TimeoutError, LookupError, OSError):
        return []
    reader = Reader()
    reader.feed(text)
    return [Passage(link.title, piece, link.url) for piece in split(reader.text())]


async def only_public(request: httpx.Request) -> None:
    """A page must not send the server to an address inside its own network. Also checked for every redirect."""
    if request.url.scheme not in ("http", "https"):
        raise httpx.UnsupportedProtocol("Only web pages can be read.")
    found = await asyncio.get_running_loop().getaddrinfo(request.url.host, None, type=socket.SOCK_STREAM)
    if not all(ipaddress.ip_address(address[4][0]).is_global for address in found):
        raise httpx.ConnectError("This address is not public.")


class Reader(HTMLParser):
    """The text of a page, without its menus."""

    SKIP = {"script", "style", "nav", "header", "footer", "aside", "form", "svg", "noscript", "button", "template"}
    BLOCKS = {"p", "div", "li", "br", "tr", "pre", "section", "article", "h1", "h2", "h3", "h4", "h5", "h6", "td"}

    def __init__(self) -> None:
        super().__init__()
        self.skipping: list[str] = []
        self.parts: list[str] = []

    def handle_starttag(self, tag: str, attrs: list) -> None:
        if tag in self.SKIP:
            self.skipping.append(tag)
        elif tag in self.BLOCKS:
            self.parts.append("\n")

    def handle_endtag(self, tag: str) -> None:
        if tag in self.skipping:  # also closes what the page forgot to close inside it
            del self.skipping[self.skipping.index(tag) :]
        elif tag in self.BLOCKS:
            self.parts.append("\n")

    def handle_data(self, data: str) -> None:
        if not self.skipping:
            self.parts.append(data)

    def text(self) -> str:
        lines = (" ".join(line.split()) for line in "".join(self.parts).split("\n"))
        # Short lines are mostly links and labels.
        return "\n\n".join(dict.fromkeys(line for line in lines if len(re.findall(r"\w+", line)) > 5))
