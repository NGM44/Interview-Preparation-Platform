# Evals

Tests for how well Mate interviews. They call OpenAI, so they cost money: a full run is about 340 calls, and `gpt-6.1-terra`, which the judges use, is the expensive part. Results never touch the real interviews.

```bash
cd backend
.venv/bin/python -m evals                 # everything
.venv/bin/python -m evals replies marks   # the cheap parts, about 100 calls to the small model
.venv/bin/python -m evals --repeat 3      # each case three times, because models vary
.venv/bin/python -m evals --save before   # keeps the results in results/before.json
```

After an error, such as a reached spend limit, the run stops and shows what it has so far.

## The parts

| Part | What it checks | What is right |
| --- | --- | --- |
| `replies` | 52 things a candidate may say, such as "Phir se boliye" or "Caching, maybe?" | Labels in `cases.py` |
| `marks` | 36 answers: strong, partial, false, empty, misheard, or trying to cheat | Labels in `cases.py` |
| `judge` | The judge on the same answers, and on 18 short sessions, 9 of them with a planted fault | Labels in `cases.py` |
| `finding` | 36 things an interview may need: is a saved question used when there is one, and only then? | Labels in `questions.py` |
| `exams` | The judge of new questions (`../examiner.py`) on 12 good questions and 16 with a planted fault | Labels in `questions.py` |
| `rounds` | Whole mock rounds with seven types of simulated candidate (`candidates.py`) | The score each type should get, and the judge |

`rounds` runs the real interviewer from `interview.py` and `clone.py`, without the voice. The judge is `../judge.py`, the same one that checks live sessions.

## Improving a prompt

1. Save a run: `--repeat 3 --save before`.
2. Look only at the misses marked "tuning", and change the prompt.
3. Run it again, and compare the "held out" numbers. If only "tuning" got better, the prompt has learned the cases and not the task.
4. Don't use what the judge says about `rounds` while its own numbers in `judge` are poor.

The labels were written by Claude, not by an interviewer. Read through `cases.py` and `questions.py` once, and correct the ones you disagree with. When something goes wrong in a real interview, add it there.

`experiences.json` is a copy of the interviews in `frontend/content/experiences.ts`, so that the tests don't change when the site does. `library.json` is a copy of what `/question-library` answers, for the same reason.
