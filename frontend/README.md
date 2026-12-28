# Futurense

Lessons on three interview topics: RAG, Behaviour (behavioural interviews) and Agents. It has 24 lessons, 7 interactive labs, and four curated lists of interview questions: Curated 30, LLM Basics 15, System Design 15 and HR Round 15.

```bash
npm install
npm run dev
```

## Signing in

Nobody has to sign in. Whoever has not is the guest account, `GUEST_EMAIL` in `../backend/.env`, which is a candidate. The server on port 8001 decides that, so start it too. To make everyone sign in again, remove `GUEST_EMAIL`, and do that before the site is hosted. "Sign out" in the menu opens `/login`, where an expert signs in.

Open the site at `localhost` and not `127.0.0.1`, or a login is not kept. There is no sign-up. To add an account, or to change its role and password, run this in `../backend`:

```bash
.venv/bin/python login.py candidate someone@example.com
.venv/bin/python login.py expert someone@example.com
```

- **Experts** see every booking, can book for anyone, add or remove interviewers and start AI calls. On the staff pages under `/admin` they approve or reject new questions, have a session judged again and delete sessions.
- **Candidates** book live interviews for themselves, and only see their own. They can open the staff pages from "Admin portal" in the menu and read everything there, but not change it.

Everyone is the same sample candidate, the id in `lib/candidate.ts`, so every visitor sees the same mock interviews, weak answers and activity log.

A login lasts 30 days, or until "Sign out" in the menu. What the browser keeps in `localStorage`, such as completed lessons, is shared by everyone who uses that browser.

The code is in `../backend/login.py`, and `proxy.ts` sends visitors to `/login`. Before the site is hosted, limit how often a password can be tried, and mark the cookie as `secure`.

## Where things are

| To change | Edit |
| --- | --- |
| Interview topics, modules, lesson order | `content/curriculum.ts` |
| Lesson text | `content/<topic>/<slug>.mdx` |
| Courses, their subjects and the choices in the enrolled banner | `content/courses.ts` |
| The Curated 30 questions | `content/curated-30.ts` |
| The other curated lists | `content/curated/<list>.ts` |
| Which curated lists there are, and their order | `content/curated-lists.ts` |
| Interview experiences and their questions | `content/experiences.ts` |
| The list of interactive labs | `content/labs.ts` |
| YouTube videos at the top of topic pages and of some lessons | `content/videos.ts` |
| Focus checks: the questions that stop a video | `content/video-checks.ts` |
| Experts on the Live Mock Interview page | `content/experts.ts` |
| Other students on that page | `content/peers.ts` |
| Colours and article typography | `app/globals.css` |
| Real Industry Talk contact and message | `content/mentor.ts` |
| Badges on the profile | `lib/badges.ts` |
| Subscription plans, their limits and what they include | `content/plans.ts` |
| Sample learners on `/admin/student` | `content/students.ts` |
| Reminder wording and what the AI call asks | `content/reminders.ts` |
| Pass mark, ready and gone-quiet rules | `lib/students.ts` |

## Add a lesson

1. Add an entry to a module in `content/curriculum.ts`.
2. Create `content/<topic>/<slug>.mdx`. Do not repeat the title, and use `##` for sections.

Reading time and the "On this page" list are worked out from the file.

These components work in any lesson without an import (see `components/mdx/`):

- `<Callout type="note | tip | trap" title="...">`
- `<Flow lanes={...} caption="..." />` for pipelines
- `<Breakdown title="..." rows={...} />` for STAR answers and agent traces
- `<Versus weak="..." strong="..." why="..." />`
- `<Quiz items={...} />`
- `<Clip name="rrf" title="..." seconds={19}>text</Clip>` for a short vertical video beside the text. Put `<name>.mp4`, `.jpg` (poster) and `.vtt` (captions) in `public/videos/`
- `<LabLink slug="..." />` to link to an interactive lab

## Curriculum

`/curriculum` shows the Year 1 subjects of the learner's course in a grid, or of the B.Tech until they choose a course. For a course that futurense.com lists without years or semesters, it shows every subject. All courses and subjects were copied from futurense.com into `content/courses.ts`, including the later years, which are not shown. RAG, Behaviour and Agents are interview topics, so they are on Home and not here.

The dotted border around the subjects marks the part that will be an iframe from the Futurense LMS. Nothing is embedded yet: the subjects inside it still come from `content/courses.ts`.

The banner on Curriculum shows the course the learner is enrolled in. They choose it themselves, and it is kept in `localStorage` with their name. They choose once: the banner has no button to change it.

## Curated lists

Home shows every list in `content/curated-lists.ts`. To add one, create `content/curated/<slug>.ts` and add it to `curatedLists`. It gets a card on Home, a page at `/curated/<slug>` and its questions in the search. Curated 30 stays at `/curated-30`, because reminders link to it.

Ticks and stars are saved by question id, so an id must not be used twice. Only Curated 30 is used by the topic practice sets, reminders, mock interviews and the student dashboard. LLM Basics 15 shares some questions with the GenAI practice set, and their text stays in `content/practice.ts`.

## Focus checks

A video on `/rag` stops about every five minutes and asks a question about the topic being taught at that moment, to see whether the learner is following. It goes on once they answer or skip the question, and after a wrong answer they can watch that part again. Skipping ahead in the video does not avoid a check.

The questions are written by hand from the video's transcript, in `content/video-checks.ts`. A video without any there plays as usual. The latest answers are kept in `localStorage`, and the list beside the player shows how many were right or skipped. The player is `components/youtube-video.tsx`.

### Futurense points

An answer earns points: 10 when it is right and 2 when it is wrong, set by `CHECK_POINTS` in `content/video-checks.ts`. A skipped question earns nothing. Coins fly from the answer to the wallet at the top right (`components/wallet.tsx`). Each question pays once, and a better answer later adds the difference.

Points pay for a live mock interview, see below. They are kept in `localStorage`, so a learner can change them. Move them to the server before the site is hosted. To give points for something else, call `earnPoints` in `lib/points.ts`.

## Interactive labs

Each topic has an Interactive Lab section. To add a lab, add an entry in `content/labs.ts` and map its slug to a component in `components/labs/index.tsx`.

The chunking lab is a standalone page in `public/labs/chunking/`, copied unchanged from its published artifact. To update it, replace those two files. The embeddings and hybrid search labs use its `vectors.js` too.

## Progress

Completed lessons, ticked questions, stars and lab entries are kept in the browser's `localStorage`, and not in the account. Only the voice agent, mock interviews, live interviews and AI calls use a server.

The left menu lists only the topics starred on Home. With none starred, it shows a hint instead.

## Voice agent

`/voice` is a live spoken conversation with an AI agent. It needs the server in `../backend`, with `OPENAI_API_KEY` set in `../backend/.env`:

```bash
cd ../backend
uv venv && uv pip install -r requirements.txt   # first time only
.venv/bin/uvicorn main:app --port 8001 --reload
```

`--reload` restarts the server when its code changes. Without it, a running server keeps the old code.

The server address is at the top of `lib/voice-client.ts`. The agent's instructions and model are in `../backend/agent.py`. `../backend/main.py` runs the conversation for every agent.

Listening and speaking happen in `../backend/voice.py`, on the computer that runs the server, so the sound is free. Whisper writes down what people say, and Kokoro reads out what Mate answers. Both only know English here. They need three things on that computer:

- `brew install whisper-cpp`, and [its model](https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin) in `~/.cache/whisper-cpp/`
- [Kokoro](https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.onnx) as `~/.cache/kokoro/variants/v1.1-kokoro-v1.0.onnx`
- [its voices](https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/voices-v1.0.bin) in `~/.cache/kokoro/`

Other places and voices can be set in `../backend/.env`, see `.env.example`. On a server without a fast graphics chip, set `WHISPER=groq`. What people say is then sent to Groq to be written down.

### Mate

Every lesson has a Mate button next to "Mark complete". It turns on the same voice agent, which also gets the lesson's full text (`content/<topic>/<slug>.mdx`), so the reader can ask about the page out loud. It turns off when they leave the lesson.

Mate searches the web when it doesn't know something, and the pages it used are shown as links. OpenAI charges for each search.

The button is `components/mate.tsx`. How Mate answers is set by `MATE_PROMPT` in `../backend/mate.py`.

### Practice with Mate

`/practice` prepares the learner for an interview out loud. Mate explains the basics of a part, asks a question, scores the answer against its key points and says what is missing. The learner tries again until the answer reaches 9 out of 10. "I don't know" gives the key points, and "repeat", "slower", "skip" and any other question work at any time.

The "Explain first" switch decides whether Mate explains each part before asking. It can be flipped during a session, and Mate follows it straight away.

There is one set for a GenAI interview and one for each topic. Topic pages and the topic cards on Home link to theirs at the top right. `/practice` lists every set, and is not in the left menu.

- **Questions:** the GenAI set, the pass mark and the full forms of abbreviations are in `content/practice.ts`. The topic sets use the questions in `content/curated-30.ts`, and Mate explains them from the lessons.
- **Scoring:** the model marks each key point as said, partly said or missing, and the score is worked out from that in `../backend/practice.py`. An answer with a mistake in it cannot pass. The prompts are in the same file.
- **Progress:** the best score for each question and the "Explain first" setting are kept in `localStorage`, so a session can be paused and continued.

### Mock AI Interview

`/interview` interviews the learner for a real job. They upload its job description (PDF, Word or text) or paste it, and Mate asks one question after another without saying how they did. The scores come at the end.

1. **Preparing** (`../backend/prepare.py`): one model reads the job and picks from the questions we already have: this site's (`/question-library`) and those that earlier interviews needed. What is missing is written from our lessons, or from a web search when they don't cover it. A stronger model then checks every new question and answer. It corrects what is wrong, and a question it rejects is written again or left out.
2. **Interviewing** (`../backend/interview.py`): answers are scored like in practice, by `../backend/session.py`, and saved straight away, so an interview can be paused and continued.
3. **Weaknesses** (`/interview/weaknesses`): answers below 7 are collected in one set for each interview. "Train" opens them in Practice with Mate, with its "Explain first" switch. A question leaves the list when it reaches 9.

The candidate's name, experience, job descriptions, answers and scores are kept in `../backend/data/interviews.db`, a SQLite file that git ignores. Every browser uses the same sample candidate (`lib/candidate.ts`). Deleting an interview on its page removes everything about it, for everyone.

### New questions

`/admin/questions` shows what interviews needed and we did not have: every new question with its answer and sources, what the judge said, how often it was used again, and which topics our lessons don't cover yet.

- **Judge** (`../backend/examiner.py`): each new question is judged in the background. For every key point it has to quote the source, and code checks that the quote is really there. A question that passes is used in later interviews. One it doubts waits until an expert approves it.
- **What is reused** (`../backend/bank.py`, `rag.py`, `web.py`): questions, embeddings, checks of this site's questions, and web searches of the last 30 days. So the more interviews there are, the fewer searches are paid for.
- **Checked again:** after 90 days if the answer depends on a product or version, otherwise after a year.
- **Search:** SerpApi, with `SERPAPI_KEY` in `../backend/.env`. Without a key that works, OpenAI searches instead, which costs about $0.01 each time.

### Testing the interviewer

`../backend/evals/` tests how well Mate interviews: whether replies are understood, whether answers are marked right, whether the judge can be trusted, whether saved questions are found and bad new ones stopped, and how whole mock rounds go with simulated candidates. Run it before and after changing a prompt or a model. Its README says how.

## Live Mock Interview

`/live` books an interview with a person on Google Meet. The page shows when each interviewer is free on a day. Pick one of them and, as an expert, who else is in the invite, and it shows which start times suit everyone. Google then emails the invite with the Meet link.

- **Experts:** the page starts with the subject matter experts in `content/experts.ts`, with their domain and industry. They are made up, but each has the `email` of a real interviewer, who gets the booking. Those emails are in `NEXT_PUBLIC_INTERVIEWERS` in `.env.local`, not in the code. To use real ones, replace them, give each the `email` they were added with as an interviewer, and turn off `sampleExperts`. "Book mock interview" then books that person. Without an `email`, the learner picks an interviewer in the form.
- **Other students:** below the experts are students to practise with, from `content/peers.ts`. They work the same way, and `samplePeers` says that they are made up. They are open to everyone and cost no points.
- **Unlocking:** experts with `open: true` can be booked by everyone. The others are locked, on every plan, until the learner completes the expert's topic, or buys the interview for 50 points (`livePoints` in `content/plans.ts`). The points are taken when the invite is sent, and come back when the interview is cancelled in the same browser. The server checks none of this.
- **Interviewers:** whoever was added under "Interviewers" on the page. Each signs in to Google once, on the computer that runs the server. An interview is in the Google Calendar of the one who was picked, so they are always in the invite.
- **Removing an interviewer:** possible once their upcoming interviews are cancelled or over. Google still lists the app on [their account](https://myaccount.google.com/connections) until they remove it there.
- **Free times of others:** those of every interviewer are known, because they connected their calendar. For anyone else, Google shows them only if they shared their Google Calendar with the interviewer who was picked, as "See only free/busy". The page says so when it can't see one. The invite can still be sent.
- **Length and hours:** `MINUTES` in `../backend/live.py`, and `OPENS` and `CLOSES` in `lib/live.ts`.
- **Changing a time:** cancel the interview and book it again. Changes made in Google Calendar are not read back.

The code is in `../backend/live.py`, and `../backend/meet.py` talks to Google. Bookings are kept in the same file as the interviews.

Set it up once. The project can be in any Google account:

1. In the [Google Cloud console](https://console.cloud.google.com), create a project and enable the Google Calendar API.
2. In Google Auth Platform, fill in the app's details with "External" as the audience. Then publish the app under Audience. While it is in testing, Google ends the connection every 7 days.
3. Under Clients, create a "Web application" client with the redirect URI `http://localhost:8001/google/callback`.
4. Put its ID and secret in `../backend/.env` as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, and restart the server on port 8001.
5. Open `/live`, press "Add an interviewer" and choose their Google account. Google warns that it has not verified the app, because it is your own: choose Advanced, then continue. Tick both calendar boxes. Do this again for each interviewer.

The connections are kept in `../backend/data/google.json`, which git ignores. They give access to the calendars, so don't share the file.

## Interview Experience

`/experiences` shows interviews that candidates went through: how it went, each round, and the questions asked. The four in `content/experiences.ts` are made up, companies included.

"Clone the Interview" makes a mock interview with the same rounds and questions, and opens it at `/interview/<id>`. From there it is like any other mock interview, with the same results and weak answers. Mate knows the company, says what each round is about when it starts, and uses what the candidate wrote about the round in the feedback. The code is in `../backend/clone.py`, which builds on `interview.py`.

To add an experience, add an entry to `content/experiences.ts`. A question is written there, or is the id of one in `content/curated-30.ts` or `content/practice.ts`.

## Plans

There are three plans: Freemium, Premium and Futurense AI. The switch at the top right of every page changes the plan, and `/plans` compares them. It is a preview: nothing is charged, and new visitors start on Futurense AI (the default in `lib/plan.ts`).

- **What each plan includes:** `needs` in `content/plans.ts` names the smallest plan for each feature. The locks, the limits and the table on `/plans` all read that file.
- **Lock something:** put it in `<PlanGate feature="...">` from `components/plan.tsx`, or use `locked("...")` from `usePlan()` in `lib/plan.ts`.
- **Limits:** talk time counts Mate in lessons and the voice agent (`lib/use-metered-call.ts`), and not practice or interviews. A mock interview counts once its questions are ready. "Reset what I used" on `/plans` clears both.

The plan and what was used are kept in `localStorage`, and the server does not check them. Real subscriptions need accounts and payments, and the limits have to move to `../backend`. The staff pages under `/admin` are the same on every plan. Live interviews work the same on every plan.

## Profile

`/profile` shows the learner's badges, what to work on, their completed interviews, the starred topics as skills, and a log of every conversation with Mate.

**Badges** fill up with progress and turn gold when they are collected. They are listed in `lib/badges.ts`, and worked out from the progress each time, so nothing about them is saved. Icons are in `components/badges.tsx`. A message shows the badge filling whenever a lesson is completed, and when any other badge that is counted in the browser is collected.

**Weaknesses, completed interviews and the activity log** come from the server on port 8001, and are in `components/profile-record.tsx`. Weaknesses are the same answers as on `/interview/weaknesses`, grouped by the lesson that covers them, with a link to it and to its topic. `lib/covers.ts` finds the lesson: the site knows it for its own questions, and for the others the server compares the question with every lesson (`lessons_for` in `../backend/rag.py`). What no lesson covers links to the GenAI practice set if it is from there, and otherwise keeps the name the interview gave it. The browser sends the candidate's id with every session (`lib/candidate.ts`), so the log also has practice, lessons and the voice agent. Sessions recorded before that have no candidate, and only show on `/admin/evals`.

**Rewards** unlock when every lesson of a skill is completed, on the plans that include them:

- **Real Industry Talk:** a call with a mentor. Booking opens WhatsApp or the email app with the request filled in, and the learner presses send there. Set the placement team's email and phone in `content/mentor.ts`.
- **Mock AI Interview:** Mate asks the topic's questions from Curated 30. It is saved by `/interviews/skill` in `../backend/api.py`, and from there it is like any other mock interview. The role Mate says is `interviewRole` in `content/curriculum.ts`.

The name and requests are kept in `localStorage`, so the lock is a nudge and not access control. `/interview`, for a job description, is open to everyone.

## Student dashboard

`/admin/student` shows staff how each learner is doing in mock interviews and who needs a reminder. The learners are made up. Everyone can open the page, but only experts can start an AI call.

A reminder opens WhatsApp or the email app with the text filled in, and staff press send there. The reminder log is kept in the browser's `localStorage`, so it is not shared between staff.

### Evals

`/admin/evals` shows how Mate did in every voice session: the voice agent, lessons, practice and mock interviews.

1. **Recording** (`../backend/recorder.py`): what was said, how Mate understood it, the marks, and how long the person waited for each reply. Only text is kept, never the audio.
2. **Judging** (`../backend/judge.py`): when a session ends, a stronger model marks each answer again without seeing Mate's marks. It also looks for faults in what Mate said, such as a false claim, or a hint in an interview. Code compares the scores, and drops every mark or fault that has no exact quote.
3. **Showing** (`../backend/reviews.py`): scores that differ by more than 2 count as different. The results of a mock interview show them as a second opinion. The learner's own scores never change.

Judging costs one model call for each answer and one for the whole session, which may search the web. Sessions are kept in the same file as the interviews. Deleting an interview also deletes its sessions.

### AI calls

"AI call" rings the learner, asks the questions in the template and writes down the answers. The code is in `lib/calls/`, copied from the voice-call-agent project. That project's README explains how a call works and the limits of a Twilio trial account. It is separate from the `/voice` page.

1. Put the settings listed in `.env.example` in `../backend/.env`, then link it once with `ln -s ../backend/.env .env.local`. The voice agent and AI calls then share one file. Restart both servers after a change.
2. In a second terminal, run `npm run tunnel -- 3000` with the port the app runs on. Twilio needs this address during a call. If voice-call-agent uses the same ngrok address, stop it first.

- A Twilio trial can only call numbers you have verified.
- One call at a time. Calls start only from the computer that runs the app.
- Each call is saved in `data/calls`, with the phone number and answers. Git ignores that folder.
