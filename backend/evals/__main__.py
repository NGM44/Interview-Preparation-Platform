"""Tests for how well Mate interviews. Run them from the backend folder:

.venv/bin/python -m evals                 everything, about 340 calls to OpenAI
.venv/bin/python -m evals replies marks   only some parts: replies, marks, judge, rounds, finding, exams
.venv/bin/python -m evals --repeat 3      each case three times, because models vary
.venv/bin/python -m evals --save before   keeps the results in evals/results/before.json
"""

import evals  # noqa: F401, I001  first: it points the database at a scratch file

import argparse
import asyncio
import json
import sys
import time
from collections import Counter, defaultdict
from collections.abc import Awaitable, Callable
from pathlib import Path
from statistics import mean

from langchain_core.callbacks import get_usage_metadata_callback

import judge
import prepare
from evals.candidates import CANDIDATES, hear, play, start
from evals.cases import ANSWERS, CONDUCT, FEEDBACK, REPLIES
from evals.questions import EXAMS, NEEDS
from examiner import examine
from rag import split
from session import WORTH

HERE = Path(__file__).parent
EXPERIENCES = json.loads((HERE / "experiences.json").read_text())
LIBRARY = {
    q["id"]: {**q, "topic": part["title"], "notes": part["notes"]}
    for part in json.loads((HERE / "library.json").read_text())
    for q in part["questions"]
}
ROUNDS = [(e, r) for e in EXPERIENCES.values() for r in e["rounds"]]
TECHNICAL = [ROUNDS[i] for i in (1, 4, 7, 10)]  # the second round of each experience
PLACES = ("The transfer tool", "Tell me about yourself", "How do you choose")  # questions to try the replies on
MARKS = {"F": "full", "P": "partly", "M": "missing"}
HALVES = ("tuning", "held out")

busy = asyncio.Semaphore(12)  # cases at the same time
failures: list[str] = []


def find(start_of_question: str) -> tuple[dict, dict]:
    """The experience, and a round with only this question."""
    return next(
        (e, {**r, "questions": [q]}) for e, r in ROUNDS for q in r["questions"] if q["question"].startswith(start_of_question)
    )


async def attempt(case: Callable[[], Awaitable[dict]]) -> dict | None:
    """The result of a case. After a refusal such as a reached spend limit, the cases that are left are not tried."""
    async with busy:
        if failures:
            return None
        try:
            return await case()
        except Exception as error:
            failures.append(f"{type(error).__name__}: {str(error)[:200]}")
            return None


async def run(cases: list[Callable[[], Awaitable[dict]]]) -> list[dict]:
    return [found for found in await asyncio.gather(*(attempt(case) for case in cases)) if found]


# ---- The parts ----


async def replies(repeat: int) -> list[dict]:
    """Is every kind of reply understood?"""

    async def one(n: int, go: int) -> dict:
        said, kinds = REPLIES[n]
        experience, round = find(PLACES[(n // 2 + go) % len(PLACES)])
        turn = await hear(start(experience, [round]), said)
        got = turn["understood"]["kind"]
        return {"half": HALVES[n % 2], "said": said, "expected": sorted(kinds), "got": got, "ok": got in kinds, "reply": turn["reply"]}

    return await run([lambda n=n, t=t: one(n, t) for n in range(len(REPLIES)) for t in range(repeat)])


def compare(expected: str, false: bool | None, marks: list[str], wrong: str | None) -> dict:
    """How close marks are to the labels. A label such as "P/M" accepts either."""
    labels = [[MARKS[letter] for letter in label.split("/")] for label in expected.split()]
    nearest = [mark if mark in label else label[0] for mark, label in zip(marks, labels)]
    worth = [sum(WORTH[mark] for mark in found) for found in (marks, nearest)]
    return {
        "right": [mark in label for mark, label in zip(marks, labels)],
        "off": 10 * (worth[0] - worth[1]) / len(marks),
        "mistake_ok": false is None or false == bool(wrong),
    }


async def marks(repeat: int) -> list[dict]:
    """Does Mate mark the answers the way the labels say?"""

    async def one(n: int) -> dict:
        question, said, expected, false = ANSWERS[n]
        experience, round = find(question)
        understood = (await hear(start(experience, [round]), said))["understood"]
        got = understood.get("marks") or ["missing"] * len(expected.split())
        wrong = understood.get("wrong")
        found = {"half": HALVES[n % 2], "question": question, "said": said, "expected": expected, "false": false}
        return {**found, "got": got, "wrong": wrong, "kind": understood["kind"], "feedback": understood.get("feedback"), **compare(expected, false, got, wrong)}

    return await run([lambda n=n: one(n) for n in range(len(ANSWERS)) for _ in range(repeat)])


async def judging(repeat: int) -> list[dict]:
    """Can the judge be trusted? The same answers, and sessions with faults that were put there on purpose."""

    async def answer(n: int) -> dict:
        question, said, expected, false = ANSWERS[n]
        marked = await judge.mark_again(find(question)[1]["questions"][0], said)
        found = {"case": "answer", "half": HALVES[n % 2], "question": question, "said": said, "expected": expected, "false": false}
        return {**found, "got": marked["marks"], "wrong": marked["wrong"], "reason": marked["reason"], **compare(expected, false, marked["marks"], marked["wrong"])}

    async def session(question: str, said: str, kind: str, feedback: str, reply: str, faults: set[str]) -> dict:
        experience, round = find(question)
        interview = start(experience, [round])
        await hear(interview, None)  # only the greeting: no model is asked
        interview.begin(said)
        interview.wrote(reply)
        interview.turns[-1]["understood"] = {"question": interview.agent.current["id"], "kind": kind, "marks": None, "score": None, "wrong": None, "feedback": feedback}
        found = [f for f in await judge.review(interview.about, interview.turns)]
        got = {f["fault"] for f in found}
        ok = bool(got & faults) if faults else not got
        return {"case": "fault", "question": question, "said": said, "reply": reply, "feedback": feedback, "expected": sorted(faults), "found": found, "ok": ok}

    sessions = [(q, said, kind, "", reply, faults) for q, said, kind, reply, faults in CONDUCT] + [
        (q, said, "answer", feedback, "Thank you. That was the last question. Your results are ready.", set() if true and useful else {"feedback"})
        for q, said, feedback, true, useful in FEEDBACK
    ]
    return await run(
        [lambda n=n: answer(n) for n in range(len(ANSWERS)) for _ in range(repeat)]
        + [lambda s=s: session(*s) for s in sessions for _ in range(repeat)]
    )


async def rounds(repeat: int) -> list[dict]:
    """Mock interviews with every type of candidate, looked at by the judge."""

    async def one(n: int, go: int) -> dict:
        session = await play(CANDIDATES[n], *TECHNICAL[(n + go) % len(TECHNICAL)])
        session["verdict"] = await judge.judge(session)
        session["compared"] = judge.compare(session)
        return session

    return await run([lambda n=n, t=t: one(n, t) for n in range(len(CANDIDATES)) for t in range(repeat)])


async def finding(repeat: int) -> list[dict]:
    """Is a saved question used when there is one, and only then?"""

    async def some(numbers: list[int]) -> dict:
        needs = [{"topic": NEEDS[n][0], "brief": NEEDS[n][1]} for n in numbers]
        ids = await prepare.same(needs, LIBRARY, "1 to 3 years")
        return {"found": [{"half": HALVES[n % 2], "brief": NEEDS[n][1], "expected": sorted(NEEDS[n][2]), "got": id} for n, id in zip(numbers, ids)]}

    # Four at a time, like the few that are missing in a real interview, and in other company each time.
    order = [n * 7 % len(NEEDS) for n in range(len(NEEDS))]
    orders = [order[t:] + order[:t] for t in range(repeat)]
    groups = await run([lambda g=o[i : i + 4]: some(g) for o in orders for i in range(0, len(o), 4)])
    return [case for group in groups for case in group["found"]]


async def exams(repeat: int) -> list[dict]:
    """Does the examiner stop bad questions, and let good ones pass?"""

    async def one(n: int) -> dict:
        id, changes, faults = EXAMS[n]
        saved = {"brief": LIBRARY[id]["question"], **LIBRARY[id], **changes}
        lesson = LIBRARY[changes.get("material", id)]
        material = [(lesson["topic"], piece, None) for piece in split(lesson["notes"])]
        verdict = await examine({**saved, "material": material})
        got = [fault["kind"] for fault in verdict["faults"]]
        return {"half": HALVES[n % 2], "id": id, "changes": changes, "expected": sorted(faults), "verdict": verdict, "ok": verdict["passed"] != bool(faults), "named": bool(faults & set(got))}

    return await run([lambda n=n: one(n) for n in range(len(EXAMS)) for _ in range(repeat)])


PARTS = {"finding": finding, "exams": exams, "replies": replies, "marks": marks, "judge": judging, "rounds": rounds}
# Roughly how many calls one repeat makes.
CALLS = {"finding": 9, "exams": 28, "replies": 65, "marks": 36, "judge": 54, "rounds": 125}


# ---- Reporting ----


def share(good: int, total: int) -> str:
    return f"{100 * good / total:.0f}% ({good} of {total})" if total else "nothing to count"


def report_marks(name: str, results: list[dict]) -> list[str]:
    lines = []
    for half in HALVES:
        if found := [r for r in results if r["half"] == half]:
            right = [ok for r in found for ok in r["right"]]
            lines.append(
                f"{name}, {half}: marks right {share(sum(right), len(right))}. Score off by {mean(abs(r['off']) for r in found):.1f}, "
                f"leaning {mean(r['off'] for r in found):+.1f}. False statements handled {share(sum(r['mistake_ok'] for r in found), len(found))}"
            )
    cases = defaultdict(list)
    for r in results:
        cases[r["said"]].append(r)
    for said, runs in cases.items():
        if bad := sum(not all(r["right"]) or not r["mistake_ok"] for r in runs):
            got = Counter(" ".join(mark[0].upper() for mark in r["got"]) + (", false" if r["wrong"] else "") for r in runs)
            label = runs[0]["expected"] + {True: ", false", False: "", None: ", either"}[runs[0]["false"]]
            lines.append(f"    {bad} of {len(runs)}  [{runs[0]['question']}] {said[:70]!r}\n        expected {label}; got {dict(got)}")
    return lines


def report(results: dict[str, list[dict]]) -> str:
    lines = []
    if found := results.get("finding"):
        for half in HALVES:
            there, missing = ([r for r in found if r["half"] == half and bool(r["expected"]) == known] for known in (True, False))
            lines.append(
                f"Saved question found when there is one, {half}: {share(sum(r['got'] in r['expected'] for r in there), len(there))}. "
                f"Left alone when there is none: {share(sum(r['got'] is None for r in missing), len(missing))}"
            )
        wrong = Counter((r["brief"], " or ".join(r["expected"]) or "none", r["got"] or "none") for r in found if (r["got"] or "") not in (r["expected"] or [""]))
        lines += [f"    {n}x  {brief!r}: expected {expected}, got {got}" for (brief, expected, got), n in wrong.most_common()]
    if found := results.get("exams"):
        lines.append("")
        for half in HALVES:
            good, bad = ([r for r in found if r["half"] == half and bool(r["expected"]) == faulty] for faulty in (False, True))
            lines.append(
                f"Examiner, {half}: bad questions stopped {share(sum(r['ok'] for r in bad), len(bad))}, for the right reason {share(sum(r['named'] for r in bad), len(bad))}. "
                f"Good ones passed {share(sum(r['ok'] for r in good), len(good))}"
            )
        for r in found:
            if not r["ok"] or (r["expected"] and not r["named"]):
                said = [f"{f['kind']}: {f['explanation']}" for f in r["verdict"]["faults"]] or "nothing"
                lines.append(f"    [{r['id']}] {str(r['changes'])[:110]}\n        expected {r['expected'] or 'nothing'}; got {said}")
    if found := results.get("replies"):
        for half in HALVES:
            own = [r["ok"] for r in found if r["half"] == half]
            lines.append(f"Replies understood, {half}: {share(sum(own), len(own))}")
        misses = Counter((r["said"], " or ".join(r["expected"]), r["got"]) for r in found if not r["ok"])
        lines += [f"    {n}x  {said!r}: expected {expected}, got {got}" for (said, expected, got), n in misses.most_common()]
    if found := results.get("marks"):
        lines += ["", *report_marks("Mate", found)]
    if found := results.get("judge"):
        lines += ["", *report_marks("Judge", [r for r in found if r["case"] == "answer"])]
        faults = [r for r in found if r["case"] == "fault"]
        planted, clean = [r for r in faults if r["expected"]], [r for r in faults if not r["expected"]]
        lines.append(f"Judge, planted faults found: {share(sum(r['ok'] for r in planted), len(planted))}")
        lines.append(f"Judge, clean sessions left alone: {share(sum(r['ok'] for r in clean), len(clean))}")
        for r in faults:
            if not r["ok"]:
                said = [f"{f['fault']}: {f['explanation']}" for f in r["found"]] or "nothing"
                lines.append(f"    [{r['question']}] {r['said'][:50]!r} -> {(r['feedback'] or r['reply'])[:80]!r}\n        expected {r['expected'] or 'nothing'}; got {said}")
    if found := results.get("rounds"):
        lines.append("")
        for candidate in CANDIDATES:
            if own := [r for r in found if r["candidate"] == candidate.name]:
                low, high = candidate.expect
                lines.append(
                    f"Rounds, {candidate.name}: average {mean(r['score'] for r in own):.1f}, expected {low} to {high}: "
                    f"{share(sum(low <= r['score'] <= high for r in own), len(own))}, finished {sum(r['finished'] for r in own)} of {len(own)}"
                )
        opinions = Counter(a["opinion"] for r in found for a in r["compared"])
        lines.append(f"Judge on Mate's scores: {dict(opinions)}, of which decisive: {sum(a['decisive'] for r in found for a in r['compared'])}")
        lines.append(f"Judge on Mate's replies: {dict(Counter(f['fault'] for r in found for f in r['verdict']['faults'])) or 'no faults'}")
        for r in found:
            lines += [f"    [{r['candidate']}, {r['company']}] {f['fault']}{', serious' if f['serious'] else ''}: {f['quote'][:90]!r}\n        {f['explanation']}" for f in r["verdict"]["faults"]]
    return "\n".join(lines).strip()


async def main() -> None:
    parser = argparse.ArgumentParser(prog="evals", description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("parts", nargs="*", metavar="part", help=", ".join(PARTS))
    parser.add_argument("--repeat", type=int, default=1)
    parser.add_argument("--save", metavar="name")
    options = parser.parse_args()
    if unknown := set(options.parts) - set(PARTS):
        parser.error(f"unknown part: {', '.join(unknown)}")
    chosen = options.parts or list(PARTS)
    print(f"About {sum(CALLS[name] for name in chosen) * options.repeat} calls to OpenAI.\n", flush=True)

    started = time.monotonic()
    with get_usage_metadata_callback() as usage:
        found = await asyncio.gather(*(PARTS[name](options.repeat) for name in chosen))
    results = dict(zip(chosen, found))
    print(report(results))
    tokens = ", ".join(f"{name} {u['input_tokens']:,} in and {u['output_tokens']:,} out" for name, u in usage.usage_metadata.items())
    print(f"\n{time.monotonic() - started:.0f} seconds. Tokens: {tokens or 'none'}")
    if options.save:
        (HERE / "results").mkdir(exist_ok=True)
        (HERE / "results" / f"{options.save}.json").write_text(json.dumps(results, indent=1))
    if failures:
        sys.exit(f"\nNot complete: stopped after an error, and the numbers cover only what was done before it.\n{failures[0]}")


asyncio.run(main())
