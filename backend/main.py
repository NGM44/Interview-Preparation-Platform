"""Voice server.

Each browser WebSocket is one spoken session. voice.py does the hearing and the speaking, on this computer.
The thinking in between is done by an agent: agent.py for the plain voice agent, mate.py for
questions about a lesson, practice.py for interview practice, interview.py for mock interviews,
clone.py for clones of interviews that candidates described.
recorder.py writes every session down, and reviews.py has it judged when it ends.

Browser <-> server messages: binary frames are 24 kHz mono PCM16 audio, text frames are JSON.
On /ws?page, /ws?practice and /ws?interview the browser first sends one text frame: the lesson being
read, the questions to practise, or the id of the interview. Practice also takes later text frames, when
a setting is changed. All of them take &candidate=<id>, which puts the session in that candidate's log.
"""

import asyncio
import json
import logging
import re
import time
from collections.abc import Awaitable, Callable
from contextlib import aclosing

from dotenv import load_dotenv

load_dotenv()  # must run before the OpenAI clients are created

from fastapi import Depends, FastAPI, WebSocket, WebSocketDisconnect  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.middleware.trustedhost import TrustedHostMiddleware  # noqa: E402

import api  # noqa: E402
import bank  # noqa: E402
import clone  # noqa: E402
import live  # noqa: E402
import login  # noqa: E402
import meet  # noqa: E402
import reviews  # noqa: E402
from agent import Agent  # noqa: E402
from mate import Mate  # noqa: E402
from practice import Practice  # noqa: E402
from recorder import Recording  # noqa: E402
from session import Session  # noqa: E402
from voice import Audio, Voice  # noqa: E402
from voice import router as voice_router  # noqa: E402

log = logging.getLogger("uvicorn.error")

BYTES_PER_SECOND = 48_000
FORGOTTEN = 3600  # seconds without a word that end a session: the microphone must not stay on in a forgotten tab

# Only pages served from this machine may connect, so other websites can't use your API key.
LOCAL_ORIGIN = re.compile(r"https?://(localhost|127\.0\.0\.1)(:\d+)?")

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=LOCAL_ORIGIN.pattern,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["content-type"],
    allow_credentials=True,  # the cookie from login.py
)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])
app.include_router(login.router)
for part in (api, clone, reviews, live, bank):  # some of their addresses are for experts only, and say so themselves
    app.include_router(part.router, dependencies=[Depends(login.signed_in)])
app.include_router(meet.router, dependencies=[Depends(login.expert)])
app.include_router(voice_router)  # it has no pages, and only stops Whisper at the end

# A sentence long enough to sound natural on its own.
SENTENCE = re.compile(r"\s*.{15,}?(?:[.!?।]+(?=\s)|[。！？]+)", re.DOTALL)

# Said while the agent is talking, these mean "I'm listening", not "stop".
LISTENING = re.compile(
    r"(?:(?:ok(?:ay)?|yes|yeah|yep|right|sure|fine|good|great|nice|i see|got it|h+m+|m+h*m+|uh[- ]?huh|a+h+|o+h+)\b[\s,.!…-]*)+",
    re.IGNORECASE,
)

Queue = asyncio.Queue[str | dict]  # text to say, and events for the browser. Ends with DONE.
DONE = {"type": "agent_done"}


class Speech:
    """One passage being read aloud."""

    def __init__(self, text: str, audio: Audio):
        self.text = text
        self.audio = audio
        self.sent = 0  # bytes of audio sent to the browser
        self.complete = False


class VoiceSession:
    def __init__(self, browser: WebSocket, voice: Voice, agent: Agent | Session, candidate: str | None):
        self.browser = browser
        self.voice = voice
        self.agent = agent
        self.recording = Recording(agent, candidate)
        self.lock = asyncio.Lock()  # what is heard and changed settings are handled one at a time
        self.changed = False  # a setting was changed, and the agent has not followed it yet

        # Hearing
        self.user_speaking = False
        self.last_spoke = time.monotonic()
        self.transcripts_pending = 0
        self.heard: list[str] = []

        # Replying
        self.turn: asyncio.Task | None = None
        self.asked: str | None = None  # what the current reply answers
        self.written = ""  # the reply so far
        self.speeches: list[Speech] = []  # the reply as it is read aloud
        self.plays_until = 0.0  # when the browser will have played all the audio sent so far
        self.waiting: list[dict] = []  # events to show once the speech before them has been heard
        self.unsaid = ""  # the rest of a reply that was interrupted
        self.unanswered = False  # the user spoke again before hearing any of the reply

    async def run(self) -> None:
        await self.browser.send_json({"type": "ready"})
        if self.agent.speaks_first:
            self.start_reply(None)
        loops = [asyncio.create_task(self.listen()), asyncio.create_task(self.follow())]
        try:
            done, _ = await asyncio.wait(loops, return_when=asyncio.FIRST_COMPLETED)
            for task in done:
                task.result()
        finally:
            if self.turn:  # they left while Mate was speaking, or just after
                self.recording.cut_off(self.rest_of_reply(self.playback()[0]))
            tasks = [*loops, *([self.turn] if self.turn else [])]
            for task in tasks:
                task.cancel()
            await asyncio.gather(*tasks, return_exceptions=True)
            reviews.keep(self.recording)

    # ---- Hearing ----

    async def listen(self) -> None:
        """Pass on what the browser sends, until they leave or have forgotten about it."""
        while self.user_speaking or time.monotonic() - self.last_spoke < FORGOTTEN:
            message = await self.browser.receive()
            if message["type"] == "websocket.disconnect":
                raise WebSocketDisconnect(message.get("code", 1000))
            if pcm := message.get("bytes"):
                self.voice.listen(pcm)
            elif text := message.get("text"):
                async with self.lock:
                    await self.change(json.loads(text))

    async def change(self, settings: dict) -> None:
        """The user changed a setting: drop what is being said and follow it straight away."""
        await self.interrupt()
        self.agent.change(settings)
        self.changed = True
        await self.reply_if_user_finished()

    async def follow(self) -> None:
        async for event in self.voice:
            async with self.lock:
                await self.handle(event)

    async def handle(self, event: tuple[str, ...]) -> None:
        match event:
            case ("started",):
                self.user_speaking = True
                await self.interrupt()

            case ("stopped",):
                self.user_speaking = False
                self.last_spoke = time.monotonic()
                self.transcripts_pending += 1
                self.recording.user_finished()

            case ("heard", text):
                self.transcripts_pending -= 1
                if text:
                    self.heard.append(text)
                await self.reply_if_user_finished()

            case ("unheard", problem):
                self.transcripts_pending -= 1
                await self.report(f"Whisper could not hear that: {problem}")
                await self.reply_if_user_finished()

            case ("unspoken", problem):
                await self.report(f"Kokoro could not say that: {problem}")

    async def interrupt(self) -> None:
        """The user started talking: go quiet immediately and stop working on the old reply."""
        if self.turn:
            self.turn.cancel()
            await asyncio.gather(self.turn, return_exceptions=True)
            self.turn = None
            position, seconds = self.playback()
            if seconds < 0.8:  # too little to have heard
                self.unanswered = True
                self.agent.take_back()
                self.recording.take_back()
            else:
                self.unsaid = self.rest_of_reply(position)
                for event in self.waiting:
                    await self.browser.send_json(event)
            self.waiting.clear()
            self.plays_until = 0.0
        self.voice.hush()
        await self.browser.send_json({"type": "interrupt"})

    def playback(self) -> tuple[int, float]:
        """How much of the reply the user has heard: characters of its text, and seconds."""
        sent = sum(speech.sent for speech in self.speeches)
        unplayed = max(0.0, self.plays_until - time.monotonic()) * BYTES_PER_SECOND
        heard = left = max(0.0, sent - unplayed)
        position = 0
        for speech in self.speeches:
            if speech.complete and left >= speech.sent:
                position += len(speech.text)
                left -= speech.sent
                continue
            # While a passage is still arriving, guess its length: about 14 characters a second.
            size = speech.sent if speech.complete else len(speech.text) / 14 * BYTES_PER_SECOND
            position += int(len(speech.text) * min(1.0, left / max(size, speech.sent, 1)))
            break
        return position, heard / BYTES_PER_SECOND

    def rest_of_reply(self, position: int) -> str:
        """What is left to say, from the start of the sentence that was cut off."""
        starts = [0, *(match.end() for match in SENTENCE.finditer(self.written))]
        start = max(s for s in starts if s <= position)
        rest = self.written[start:]
        if start == starts[-1] and position - start > 0.6 * len(rest):
            return ""  # nearly done with the last sentence: they know what it was going to say
        return rest

    # ---- Replying ----

    async def reply_if_user_finished(self) -> None:
        # If the user paused and carried on, wait and answer everything they said together.
        if self.user_speaking or self.transcripts_pending:
            return
        text = " ".join(self.heard)
        self.heard.clear()
        rest, self.unsaid = self.unsaid, ""
        if self.changed:
            self.changed = self.unanswered = False
            self.start_reply(None)
            return
        if self.unanswered:
            self.unanswered = False
            await self.browser.send_json({"type": "again"})
            self.start_reply(" ".join(filter(None, [self.asked, text])) or None)
        elif rest and (not text or LISTENING.fullmatch(text)):  # a noise, or just "okay"
            self.start(lambda sentences: self.carry_on(rest, sentences))
        elif text:
            self.recording.cut_off(rest)
            self.start_reply(text)

    def start_reply(self, text: str | None) -> None:
        self.asked = text
        self.recording.begin(text)
        self.start(lambda sentences: self.think(text, sentences))

    def start(self, write: Callable[[Queue], Awaitable[None]]) -> None:
        self.written, self.speeches = "", []
        self.turn = asyncio.create_task(self.perform(write))

    async def perform(self, write: Callable[[Queue], Awaitable[None]]) -> None:
        """Write and speak at the same time, so speech starts after the first sentence."""
        sentences: Queue = asyncio.Queue()
        try:
            async with asyncio.TaskGroup() as tasks:
                tasks.create_task(write(sentences))
                tasks.create_task(self.speak(sentences))
        except* WebSocketDisconnect:
            pass
        except* Exception as errors:
            log.exception("Reply failed")
            await self.report(str(errors.exceptions[0]))

    async def carry_on(self, rest: str, sentences: Queue) -> None:
        self.written = rest
        sentences.put_nowait(rest)
        sentences.put_nowait(DONE)

    async def think(self, text: str | None, sentences: Queue) -> None:
        if text:
            await self.browser.send_json({"type": "user", "text": text})
        unspoken = ""
        try:
            async with aclosing(self.agent.reply(text)) as parts:
                async for part in parts:
                    self.recording.wrote(part)
                    if isinstance(part, str):
                        self.written += part
                        unspoken += part
                        await self.browser.send_json({"type": "agent", "text": part})
                        while match := SENTENCE.match(unspoken):
                            sentences.put_nowait(match.group())
                            unspoken = unspoken[match.end() :]
                    elif part["type"] == "speed":
                        self.voice.speed = part["speed"]
                    elif part["type"] in ("practice", "interview"):  # shown when the user has heard what came before it
                        if unspoken:
                            sentences.put_nowait(unspoken)
                            unspoken = ""
                        self.waiting.append(part)
                        sentences.put_nowait(part)
                    else:
                        await self.browser.send_json(part)
        finally:  # also when they interrupt it
            self.recording.understood()
        if unspoken:
            sentences.put_nowait(unspoken)
        sentences.put_nowait(DONE)

    async def speak(self, sentences: Queue) -> None:
        """Request the next passage while the current one is arriving, so there are no gaps."""
        speeches: asyncio.Queue[Speech | dict] = asyncio.Queue()
        slots = asyncio.Semaphore(2)

        async def request() -> None:
            event = None
            while event is not DONE:
                await slots.acquire()
                # Take everything written so far: longer passages have better intonation.
                text, event = "", None
                while event is None and not (text and sentences.empty()):
                    item = await sentences.get()
                    if isinstance(item, str):
                        text += item
                    else:
                        event = item
                if text.strip():
                    speech = Speech(text, self.voice.say(text))
                    self.speeches.append(speech)
                    speeches.put_nowait(speech)
                else:
                    slots.release()
                if event:
                    speeches.put_nowait(event)

        async def deliver() -> None:
            while (item := await speeches.get()) is not DONE:
                if isinstance(item, Speech):
                    while pcm := await item.audio.get():
                        self.recording.speaks()
                        await self.browser.send_bytes(pcm)
                        item.sent += len(pcm)
                        starts = max(self.plays_until, time.monotonic())
                        self.plays_until = starts + len(pcm) / BYTES_PER_SECOND
                    item.complete = True
                    slots.release()
                else:
                    await asyncio.sleep(max(0.0, self.plays_until - time.monotonic()))
                    await self.browser.send_json(item)
                    self.waiting.remove(item)
            await self.browser.send_json(DONE)

        async with asyncio.TaskGroup() as tasks:
            tasks.create_task(request())
            tasks.create_task(deliver())

    async def report(self, message: str) -> None:
        log.error(message)
        self.recording.error(message)
        await self.browser.send_json({"type": "error", "message": message})


async def choose_agent(browser: WebSocket) -> Agent | Session:
    if "page" in browser.query_params:
        return Mate(await browser.receive_json())
    if "practice" in browser.query_params:
        return Practice(await browser.receive_json())
    if "interview" in browser.query_params:
        return clone.interviewer((await browser.receive_json())["id"])
    return Agent()


@app.websocket("/ws")
async def voice(browser: WebSocket) -> None:
    if not LOCAL_ORIGIN.fullmatch(browser.headers.get("origin", "")) or not login.user_of(browser):
        await browser.close(code=1008)
        return
    await browser.accept()
    try:
        try:
            agent = await choose_agent(browser)
        except LookupError as error:  # there is nothing to talk about
            await browser.send_json({"type": "error", "message": str(error)})
            await browser.close()
            return
        async with Voice(agent.patience_ms, agent.vocabulary, agent.speed) as speaker:
            await VoiceSession(browser, speaker, agent, browser.query_params.get("candidate")).run()
    except WebSocketDisconnect:
        pass  # the user hung up
    except Exception as error:
        log.exception("Voice session ended")
        await browser.send_json({"type": "error", "message": f"The voice connection failed: {error}"})
        await browser.close()
