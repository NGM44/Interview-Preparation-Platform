"""Mate's ears and voice: Whisper hears and Kokoro speaks, both on this computer, so the sound of a session is free.

    microphone -> a small model notices when someone speaks -> Whisper writes down what they said
    the agent's text -> Kokoro reads it out, sentence by sentence

Both know only English here. Whisper runs as a program of its own (`brew install whisper-cpp`). On a computer without
a fast graphics chip, such as a rented server, set WHISPER=groq: what people say is then sent to Groq to be written down.
"""

import asyncio
import io
import logging
import os
import re
import shutil
import socket
import wave
from collections.abc import AsyncIterator
from concurrent.futures import ThreadPoolExecutor
from contextlib import asynccontextmanager
from functools import cache
from pathlib import Path

import httpx
import numpy as np
import soxr
from fastapi import APIRouter, FastAPI
from kokoro_onnx import Kokoro
from openai import AsyncOpenAI
from pysilero_vad import SileroVoiceActivityDetector

log = logging.getLogger("uvicorn.error")

CACHE = Path.home() / ".cache"
KOKORO = Path(os.environ.get("KOKORO_MODEL", CACHE / "kokoro/variants/v1.1-kokoro-v1.0.onnx"))
VOICES = Path(os.environ.get("KOKORO_VOICES", CACHE / "kokoro/voices-v1.0.bin"))
VOICE = os.environ.get("KOKORO_VOICE", "af_heart")
WHISPER = Path(os.environ.get("WHISPER_MODEL", CACHE / "whisper-cpp/ggml-large-v3-turbo-q5_0.bin"))

BROWSER_RATE = 24_000  # sound to and from the browser, and what Kokoro makes
RATE = 16_000  # what Whisper and the voice detector need
FRAME = SileroVoiceActivityDetector.chunk_bytes()
FRAME_MS = FRAME // 2 * 1000 // RATE
SECOND = RATE * 2  # bytes

# When someone is speaking. Starting needs more certainty than carrying on.
STARTS, GOES_ON = 0.5, 0.35
SURE = 3  # loud frames in a row before it counts as speech and not as a click
AROUND = SECOND * 2 // 5  # sound to keep before and after speech, or the first and last letters are lost
# A long answer is written down in parts while it is still going on, so there is less to wait for at the end.
PAUSE_MS, PART = 640, 8 * SECOND


Audio = asyncio.Queue[bytes | None]  # what Kokoro reads out. Ends with None.


class Voice:
    """The ears and voice of one session. `async with` starts it, and `async for` tells what it notices:

    ("started",)          they began to speak
    ("stopped",)          they were quiet for `patience_ms`, so their turn is over
    ("heard", text)       what they said in a turn, or "" if it was only a noise
    ("unheard", problem)  Whisper could not write a turn down
    ("unspoken", problem) Kokoro could not read something out
    """

    def __init__(self, patience_ms: int, vocabulary: list[str], speed: float) -> None:
        self.events: asyncio.Queue[tuple[str, ...]] = asyncio.Queue()
        self.tasks: set[asyncio.Task] = set()

        # Hearing
        self.patience_ms = patience_ms
        self.vocabulary = f"An interview about {', '.join(vocabulary)}." if vocabulary else ""
        self.detector = SileroVoiceActivityDetector()
        self.resampler = soxr.ResampleStream(BROWSER_RATE, RATE, 1, dtype="int16")
        self.unread = b""  # less than one frame
        self.speaking = False
        self.loud = 0  # frames of speech in a row
        self.quiet_ms = 0  # since the last speech
        self.voiced = 0  # frames of speech in the current part
        self.sound = bytearray()  # the current part of what they say
        self.parts: list[asyncio.Task[str]] = []
        self.last: asyncio.Task | None = None  # the turn before

        # Speaking
        self.speed = speed
        self.texts: asyncio.Queue[tuple[str, Audio]] = asyncio.Queue()
        self.reading: Audio | None = None  # what is being read out now

    async def __aenter__(self) -> "Voice":
        await asyncio.gather(whisper(), in_thread(kokoro))
        self.start(self.read_out())
        return self

    async def __aexit__(self, *_) -> None:
        for task in self.tasks:
            task.cancel()
        await asyncio.gather(*self.tasks, return_exceptions=True)

    def start(self, work) -> asyncio.Task:
        task = asyncio.create_task(work)
        self.tasks.add(task)
        task.add_done_callback(self.tasks.discard)
        return task

    def __aiter__(self) -> "Voice":
        return self

    async def __anext__(self) -> tuple[str, ...]:
        return await self.events.get()

    def tell(self, *event: str) -> None:
        self.events.put_nowait(event)

    # ---- Hearing ----

    def listen(self, pcm: bytes) -> None:
        """The next bit of sound from the microphone."""
        samples = np.frombuffer(pcm, dtype="<i2")
        self.unread += self.resampler.resample_chunk(samples).tobytes()
        while len(self.unread) >= FRAME:
            frame, self.unread = self.unread[:FRAME], self.unread[FRAME:]
            self.hear(frame, self.detector(frame))

    def hear(self, frame: bytes, chance: float) -> None:
        """One moment of sound, and how likely it is that someone speaks in it."""
        speech = chance > (GOES_ON if self.speaking else STARTS)
        self.loud = self.loud + 1 if speech else 0
        self.quiet_ms = 0 if speech else self.quiet_ms + FRAME_MS
        self.voiced += speech
        self.sound += frame
        if not self.speaking:
            del self.sound[: -(AROUND + SURE * FRAME)]
            if self.loud == SURE:
                self.speaking, self.voiced = True, SURE
                self.tell("started")
        elif self.quiet_ms >= self.patience_ms:
            self.speaking = False
            self.end_part()
            self.last = self.start(self.end_turn(self.parts, self.last))
            self.parts = []
            self.tell("stopped")
        elif self.quiet_ms == PAUSE_MS and len(self.sound) > PART:
            self.end_part()

    def end_part(self) -> None:
        silence = self.quiet_ms * SECOND // 1000
        sound = bytes(self.sound[: len(self.sound) - max(0, silence - AROUND)])
        if self.voiced:
            self.parts.append(self.start(transcribe(sound, self.vocabulary)))
        self.sound.clear()
        self.voiced = 0

    async def end_turn(self, parts: list[asyncio.Task[str]], before: asyncio.Task | None) -> None:
        said = await asyncio.gather(*parts, return_exceptions=True)
        if before:
            await asyncio.wait([before])  # what was said first is told first
        if failed := next((part for part in said if isinstance(part, BaseException)), None):
            log.error("Whisper failed", exc_info=failed)
            self.tell("unheard", str(failed))
        else:
            self.tell("heard", " ".join(filter(None, said)))

    # ---- Speaking ----

    def say(self, text: str) -> Audio:
        """Read this out after everything before it."""
        audio: Audio = asyncio.Queue()
        self.texts.put_nowait((text, audio))
        return audio

    def hush(self) -> None:
        """Forget everything that has not been read out yet."""
        while not self.texts.empty():
            self.texts.get_nowait()
        self.reading = None

    async def read_out(self) -> None:
        while True:
            text, audio = await self.texts.get()
            self.reading = audio
            try:
                for sentence in sentences(text):
                    if self.reading is not audio:
                        break
                    audio.put_nowait(await in_thread(speak, sentence, self.speed))
            except Exception as error:
                log.exception("Kokoro failed")
                self.tell("unspoken", str(error))
            audio.put_nowait(None)


# ---- Kokoro ----

kokoro_thread = ThreadPoolExecutor(1, "kokoro")  # it can't read two texts at once


async def in_thread(work, *args):
    return await asyncio.get_running_loop().run_in_executor(kokoro_thread, work, *args)


@cache
def kokoro() -> Kokoro:
    if missing := [str(file) for file in (KOKORO, VOICES) if not file.exists()]:
        raise RuntimeError(f"Mate's voice needs {' and '.join(missing)}. The README says where to get it.")
    made = Kokoro(str(KOKORO), str(VOICES))
    made.create("Hello.", voice=VOICE)  # the first time is slow
    return made


def speak(text: str, speed: float) -> bytes:
    samples, _ = kokoro().create(text, voice=VOICE, speed=speed, lang="en-gb" if VOICE.startswith("b") else "en-us")
    pause = np.zeros(int(0.25 * BROWSER_RATE), dtype=samples.dtype)
    return (np.clip(np.concatenate([samples, pause]), -1, 1) * 32767).astype("<i2").tobytes()


def sentences(text: str) -> list[str]:
    """Short ones are read together with the next, which sounds more natural."""
    joined: list[str] = []
    for sentence in re.split(r"(?<=[.!?])\s+", text.strip()):
        if joined and len(joined[-1]) < 40:
            joined[-1] += f" {sentence}"
        else:
            joined.append(sentence)
    return [sentence for sentence in joined if re.search(r"\w", sentence)]


# ---- Whisper ----

server: asyncio.subprocess.Process | None = None
address = ""
starting = asyncio.Lock()

# What Whisper writes when it hears breathing, a cough or a keyboard.
NOTHING = re.compile(
    r"\W*((thank you|thanks)( (so|very) much)?( for watching)?|you|bye|\[.*\]|\(.*\))?\W*", re.IGNORECASE
)


async def whisper() -> AsyncOpenAI:
    """Something that writes down speech, wherever it runs."""
    if os.environ.get("WHISPER") == "groq":
        return client("https://api.groq.com/openai/v1", os.environ["GROQ_API_KEY"])
    async with starting:
        if not server or server.returncode is not None:
            await start_whisper()
    return client(f"{address}/v1", "none")


@cache
def client(url: str, key: str) -> AsyncOpenAI:
    return AsyncOpenAI(base_url=url, api_key=key, timeout=60)


async def start_whisper() -> None:
    global server, address
    program = shutil.which("whisper-server")
    if not program or not WHISPER.exists():
        missing = str(WHISPER) if program else "whisper-server"
        raise RuntimeError(f"Mate's voice needs {missing}. The README says where to get it.")
    with socket.socket() as free:
        free.bind(("127.0.0.1", 0))
        port = free.getsockname()[1]
    address = f"http://127.0.0.1:{port}"
    options = ["--host", "127.0.0.1", "--port", str(port), "--inference-path", "/v1/audio/transcriptions", "-l", "en"]
    nowhere = asyncio.subprocess.DEVNULL
    server = await asyncio.create_subprocess_exec(
        program, "-m", str(WHISPER), *options, "--suppress-nst", stdin=nowhere, stdout=nowhere, stderr=nowhere
    )
    async with httpx.AsyncClient() as http:
        for _ in range(300):
            try:
                await http.get(address, timeout=1)
                return
            except httpx.TransportError:
                if server.returncode is not None:
                    break
                await asyncio.sleep(0.1)
    raise RuntimeError("whisper-server did not start.")


async def transcribe(sound: bytes, vocabulary: str) -> str:
    file = io.BytesIO()
    with wave.open(file, "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(RATE)
        out.writeframes(sound)
    answer = await (await whisper()).audio.transcriptions.create(
        model="whisper-large-v3-turbo",
        file=("speech.wav", file.getvalue(), "audio/wav"),
        prompt=vocabulary,
        language="en",
        temperature=0,
    )
    text = " ".join(answer.text.split())
    if NOTHING.fullmatch(text) or (len(text.split()) > 3 and text.strip(" .") in vocabulary):  # it repeats the hint
        return ""
    return text


@asynccontextmanager
async def stop_whisper(_: FastAPI) -> AsyncIterator[None]:
    yield
    if server and server.returncode is None:
        server.terminate()
        await server.wait()


router = APIRouter(lifespan=stop_whisper)
